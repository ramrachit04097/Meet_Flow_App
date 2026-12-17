import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AIAnalysisReport,
  AIExtractedTask,
  ActivityEvent,
  AppNotification,
  ChatMessage,
  Company,
  Meeting,
  NotificationPrefs,
  TaskItem,
  TaskPriority,
  TaskStatus,
  Transcript,
  User,
  UserRole,
} from '../src/types';

const COOKIE_NAME = 'meetflow_session';
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function stripEnvValue(val?: string): string {
  return (val || '').trim().replace(/^['"]|['"]$/g, '').trim();
}

function getRawSupabaseConfig(): { rawUrl: string; key: string } {
  const rawUrl = stripEnvValue(
    process.env.SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.VITE_SUPABASE_URL ||
      process.env.SUPABASE_PROJECT_URL
  );
  const key = stripEnvValue(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_SECRET_KEY ||
      process.env.SUPABASE_SERVICE_KEY
  );
  return { rawUrl, key };
}

function getSessionSecret(): string {
  const envSecret = stripEnvValue(process.env.SESSION_SECRET);
  if (envSecret) return envSecret;

  const { key } = getRawSupabaseConfig();
  if (key && !key.includes('MY_')) {
    return crypto
      .createHmac('sha256', 'meetflow-session-signing-v1')
      .update(key)
      .digest('hex');
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

function normalizeSupabaseUrl(rawUrl: string, serviceKey: string): string | null {
  let url = stripEnvValue(rawUrl).replace(/\/+$/, '');
  if (!url) return null;

  const dashboardMatch = url.match(/supabase\.com\/(?:dashboard\/)?project\/([a-z0-9]+)/i);
  if (dashboardMatch?.[1]) {
    return `https://${dashboardMatch[1]}.supabase.co`;
  }

  if (/^https?:\/\/(app\.)?supabase\.com(\/|$)/i.test(url)) {
    try {
      const parts = serviceKey.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
          ref?: string;
        };
        if (payload.ref && /^[a-z0-9]+$/i.test(payload.ref)) {
          return `https://${payload.ref}.supabase.co`;
        }
      }
    } catch {
      return null;
    }
    return null;
  }

  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function getSupabase(): SupabaseClient | null {
  const { rawUrl, key } = getRawSupabaseConfig();
  if (!rawUrl || !key || rawUrl.includes('your-project') || key.includes('MY_')) {
    return null;
  }
  const url = normalizeSupabaseUrl(rawUrl, key);
  if (!url) {
    return null;
  }
  try {
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } catch {
    return null;
  }
}

function sanitizeDbError(message?: string): string {
  const msg = (message || '').trim();
  if (!msg || /<!doctype|<html/i.test(msg)) {
    return 'Unable to reach the workspace database. Verify SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your deployment environment variables.';
  }
  return msg;
}

function escapeIlike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  try {
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(password, salt, 64);
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

interface SessionPayload {
  uid: string;
  role: UserRole;
  cid: string;
  exp: number;
}

function signSessionToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const maxAgeSec = 7 * 24 * 60 * 60;
  if (isHttps) {
    res.setHeader(
      'Set-Cookie',
      `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; Secure; SameSite=None; Partitioned`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Lax`
    );
  }
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  if (isHttps) {
    res.setHeader(
      'Set-Cookie',
      `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`
    );
  }
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function nowTimestamp(): string {
  const d = new Date();
  return `${todayISO()} ${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}`;
}

function mapCompany(row: Record<string, unknown>): Company {
  return {
    id: String(row.id),
    name: String(row.name),
    registrationId: row.registration_id ? String(row.registration_id) : undefined,
    industry: row.industry ? String(row.industry) : undefined,
    createdAt: String(row.created_at),
  };
}

function mapUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    password: '',
    role: row.role as UserRole,
    fullName: String(row.full_name),
    designation: String(row.designation),
    companyId: String(row.company_id),
    companyName: String(row.company_name),
    companyEmail: String(row.company_email),
    personalEmail: String(row.personal_email),
    employeeId: row.employee_id ? String(row.employee_id) : undefined,
    status: row.status as User['status'],
    registrationDate: String(row.registration_date),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
    notificationPrefs: (row.notification_prefs as NotificationPrefs) || {
      taskAssignments: true,
      deadlineReminders: true,
      meetingAlerts: true,
      approvalUpdates: true,
      weeklyDigest: false,
    },
  };
}

function mapMeeting(row: Record<string, unknown>): Meeting {
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    title: String(row.title),
    description: String(row.description || ''),
    date: String(row.date),
    startTime: String(row.start_time),
    endTime: String(row.end_time),
    participantIds: Array.isArray(row.participant_ids)
      ? (row.participant_ids as string[])
      : [],
    agenda: String(row.agenda || ''),
    status: row.status as Meeting['status'],
    durationMinutes:
      typeof row.duration_minutes === 'number' ? row.duration_minutes : undefined,
    notes: row.notes ? String(row.notes) : undefined,
    createdBy: String(row.created_by),
    rsvpSent: Boolean(row.rsvp_sent),
    createdAt: String(row.created_at),
  };
}

function mapTranscript(row: Record<string, unknown>): Transcript {
  return {
    id: String(row.id),
    meetingId: String(row.meeting_id),
    companyId: String(row.company_id),
    content: String(row.content || ''),
    durationLabel: String(row.duration_label || '0m 00s'),
    hasRecording: Boolean(row.has_recording),
    updatedAt: String(row.updated_at),
  };
}

function mapTask(row: Record<string, unknown>): TaskItem {
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    title: String(row.title),
    description: String(row.description || ''),
    assignedToId: String(row.assigned_to_id),
    assignedById: String(row.assigned_by_id),
    priority: row.priority as TaskPriority,
    assignedDate: String(row.assigned_date),
    deadline: String(row.deadline),
    status: row.status as TaskStatus,
    relatedMeetingId: row.related_meeting_id
      ? String(row.related_meeting_id)
      : undefined,
    relatedMeetingTitle: row.related_meeting_title
      ? String(row.related_meeting_title)
      : undefined,
    updatedAt: String(row.updated_at),
  };
}

function mapNotification(row: Record<string, unknown>): AppNotification {
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    recipientId: String(row.recipient_id),
    title: String(row.title),
    message: String(row.message),
    category: row.category as AppNotification['category'],
    createdAt: String(row.created_at),
    read: Boolean(row.read),
    targetSection: row.target_section
      ? (String(row.target_section) as AppNotification['targetSection'])
      : undefined,
  };
}

function mapActivity(row: Record<string, unknown>): ActivityEvent {
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    actorName: String(row.actor_name),
    actorId: String(row.actor_id),
    action: String(row.action),
    target: String(row.target),
    timestamp: String(row.timestamp),
  };
}

function mapChat(row: Record<string, unknown>): ChatMessage {
  return {
    id: String(row.id),
    sender: row.sender as ChatMessage['sender'],
    text: String(row.text),
    timestamp: String(row.timestamp),
  };
}

function mapExtractedTask(row: Record<string, unknown>): AIExtractedTask {
  return {
    id: String(row.id),
    meetingId: String(row.meeting_id),
    title: String(row.title),
    description: String(row.description || ''),
    suggestedEmployeeId: String(row.suggested_employee_id),
    priority: row.priority as TaskPriority,
    suggestedDeadline: String(row.suggested_deadline),
    meetingReference: String(row.meeting_reference),
    approved: Boolean(row.approved),
    assigned: Boolean(row.assigned),
    assignedTaskId: row.assigned_task_id ? String(row.assigned_task_id) : undefined,
  };
}

interface AuthedRequest extends Request {
  authUser?: User;
  supabase?: SupabaseClient;
}

function asyncWrap(
  fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<void> | void
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AuthedRequest, res, next)).catch(next);
  };
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);

  // Guard for serverless runtimes (like Vercel) that pre-parse req.body before Express runs
  app.use((req: Request, res: Response, next: NextFunction) => {
    const r = req as Request & { _body?: boolean };
    try {
      const preParsed = r.body;
      if (
        preParsed !== undefined &&
        typeof preParsed === 'object' &&
        preParsed !== null &&
        !Buffer.isBuffer(preParsed)
      ) {
        r._body = true;
      }
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    next();
  });

  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const sb = getSupabase();
    res.json({ ok: true, configured: Boolean(sb) });
  });

  const requireSupabase = (req: AuthedRequest, res: Response, next: NextFunction) => {
    const sb = getSupabase();
    if (!sb) {
      res.status(503).json({
        error:
          'Workspace service is not configured yet. Please ensure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in your server environment variables.',
      });
      return;
    }
    req.supabase = sb;
    next();
  };

  const requireCsrfHeader = (req: Request, res: Response, next: NextFunction) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      const hasCustomHeader = req.headers['x-requested-with'] === 'MeetFlow';
      const hasBearer =
        typeof req.headers.authorization === 'string' &&
        req.headers.authorization.startsWith('Bearer ');
      if (!hasCustomHeader && !hasBearer) {
        res.status(403).json({ error: 'Missing required request verification header.' });
        return;
      }
    }
    next();
  };

  const requireAuth = asyncWrap(async (
    req: AuthedRequest,
    res: Response,
    next: NextFunction
  ) => {
    const sb = req.supabase;
    if (!sb) {
      res.status(503).json({ error: 'Workspace service is unavailable.' });
      return;
    }
    const authHeader = req.headers.authorization;
    const bearerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
    const cookies = parseCookies(req);
    const token = bearerToken || cookies[COOKIE_NAME] || '';

    const payload = token ? verifySessionToken(token) : null;
    if (!payload) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { data, error } = await sb
      .from('users')
      .select('*')
      .eq('id', payload.uid)
      .maybeSingle();

    if (error || !data) {
      res.status(401).json({ error: 'Session no longer valid.' });
      return;
    }

    const user = mapUser(data as Record<string, unknown>);
    if (user.role === 'EMPLOYEE' && user.status !== 'APPROVED') {
      res.status(403).json({ error: 'Account is not approved.' });
      return;
    }

    req.authUser = user;
    next();
  });

  const requireManager = (
    req: AuthedRequest,
    res: Response,
    next: NextFunction
  ) => {
    if (!req.authUser || req.authUser.role !== 'MANAGER') {
      res.status(403).json({ error: 'Manager access required.' });
      return;
    }
    next();
  };

  app.use('/api', requireCsrfHeader, requireSupabase);

  // Auth routes
  app.post('/api/auth/login', asyncWrap(async (req: AuthedRequest, res: Response) => {
    const sb = req.supabase!;
    const { userId, password, role } = (req.body || {}) as {
      userId?: string;
      password?: string;
      role?: UserRole;
    };

    if (!userId?.trim() || !password || !role) {
      res.status(400).json({ error: 'User ID, password, and role are required.' });
      return;
    }

    const cleanId = userId.trim().toLowerCase();
    const { data, error } = await sb
      .from('users')
      .select('*')
      .ilike('user_id', escapeIlike(cleanId))
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Login query error:', error);
      res.status(500).json({ error: sanitizeDbError(error.message) });
      return;
    }
    if (!data) {
      res.status(401).json({ error: 'No account found with that User ID.' });
      return;
    }

    const row = data as Record<string, unknown>;
    if (!verifyPassword(password, String(row.password_hash || ''))) {
      res.status(401).json({ error: 'Incorrect password. Please try again.' });
      return;
    }

    const user = mapUser(row);
    if (user.role !== role) {
      res.status(403).json({
        error: `This User ID is registered as ${
          user.role === 'MANAGER' ? 'a Manager' : 'an Employee'
        }. Switch the role selector above.`,
      });
      return;
    }

    if (user.role === 'EMPLOYEE' && user.status === 'PENDING') {
      res.status(403).json({
        error:
          'Your account is currently PENDING approval by your company manager. Please wait for approval before logging in.',
      });
      return;
    }
    if (user.role === 'EMPLOYEE' && user.status === 'REJECTED') {
      res.status(403).json({
        error:
          'Your registration request was declined by your company manager. Please contact your administrator.',
      });
      return;
    }

    const token = signSessionToken({
      uid: user.id,
      role: user.role,
      cid: user.companyId,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    setSessionCookie(req, res, token);

    res.json({ user, token });
  }));

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  app.post('/api/auth/register-manager', asyncWrap(async (req: AuthedRequest, res: Response) => {
    const sb = req.supabase!;
    const body = (req.body || {}) as Record<string, string>;
    const cleanUserId = (body.userId || '').trim().toLowerCase();
    const companyName = (body.companyName || '').trim();

    if (
      !cleanUserId ||
      !companyName ||
      !body.fullName?.trim() ||
      !body.designation?.trim() ||
      !body.companyEmail?.trim() ||
      !body.personalEmail?.trim() ||
      !body.password ||
      body.password.length < 6
    ) {
      res.status(400).json({ error: 'Complete all required fields (password min. 6 chars).' });
      return;
    }

    const { data: existingUser, error: uErr } = await sb
      .from('users')
      .select('id')
      .ilike('user_id', escapeIlike(cleanUserId))
      .limit(1)
      .maybeSingle();
    if (uErr) {
      console.error('Register manager check user error:', uErr);
      res.status(500).json({
        error: `Database error verifying user ID: ${sanitizeDbError(uErr.message)}`,
      });
      return;
    }
    if (existingUser) {
      res.status(409).json({ error: 'This User ID is already taken. Choose another one.' });
      return;
    }

    const { data: existingCompany, error: compCheckErr } = await sb
      .from('companies')
      .select('*')
      .ilike('name', escapeIlike(companyName))
      .limit(1)
      .maybeSingle();

    if (compCheckErr) {
      console.error('Register manager check company error:', compCheckErr);
      res.status(500).json({
        error: `Failed to verify company workspace: ${sanitizeDbError(compCheckErr.message)}`,
      });
      return;
    }

    const companyId = existingCompany
      ? String((existingCompany as Record<string, unknown>).id)
      : `comp-${Date.now()}`;

    if (!existingCompany) {
      const { error: compErr } = await sb.from('companies').insert({
        id: companyId,
        name: companyName,
        registration_id: body.companyRegId?.trim() || null,
        industry: 'Enterprise Operations',
        created_at: todayISO(),
      });
      if (compErr) {
        console.error('Register manager insert company error:', compErr);
        res.status(500).json({
          error: `Failed to create company workspace: ${sanitizeDbError(compErr.message)}`,
        });
        return;
      }
    }

    const { error: usrErr } = await sb.from('users').insert({
      id: `usr-mgr-${Date.now()}`,
      user_id: cleanUserId,
      password_hash: hashPassword(body.password),
      role: 'MANAGER',
      full_name: body.fullName.trim(),
      designation: body.designation.trim(),
      company_id: companyId,
      company_name: existingCompany
        ? String((existingCompany as Record<string, unknown>).name)
        : companyName,
      company_email: body.companyEmail.trim(),
      personal_email: body.personalEmail.trim(),
      status: 'APPROVED',
      registration_date: todayISO(),
      notification_prefs: {
        taskAssignments: true,
        deadlineReminders: true,
        meetingAlerts: true,
        approvalUpdates: true,
        weeklyDigest: true,
      },
    });

    if (usrErr) {
      console.error('Register manager insert user error:', usrErr);
      res.status(500).json({
        error: `Failed to create manager account: ${sanitizeDbError(usrErr.message)}`,
      });
      return;
    }

    res.json({ ok: true });
  }));

  app.post('/api/auth/register-employee', asyncWrap(async (req: AuthedRequest, res: Response) => {
    const sb = req.supabase!;
    const body = (req.body || {}) as Record<string, string>;
    const cleanUserId = (body.userId || '').trim().toLowerCase();
    const companyName = (body.companyName || '').trim();

    if (
      !cleanUserId ||
      !companyName ||
      !body.fullName?.trim() ||
      !body.employeeId?.trim() ||
      !body.designation?.trim() ||
      !body.companyEmail?.trim() ||
      !body.personalEmail?.trim() ||
      !body.password ||
      body.password.length < 6
    ) {
      res.status(400).json({ error: 'Complete all required fields (password min. 6 chars).' });
      return;
    }

    const { data: existingUser, error: uErr } = await sb
      .from('users')
      .select('id')
      .ilike('user_id', escapeIlike(cleanUserId))
      .limit(1)
      .maybeSingle();
    if (uErr) {
      res.status(500).json({
        error: `Database error verifying user ID: ${sanitizeDbError(uErr.message)}`,
      });
      return;
    }
    if (existingUser) {
      res.status(409).json({ error: 'This User ID is already taken. Choose another one.' });
      return;
    }

    const { data: matchedComp, error: cErr } = await sb
      .from('companies')
      .select('*')
      .ilike('name', escapeIlike(companyName))
      .limit(1)
      .maybeSingle();

    if (cErr) {
      res.status(500).json({
        error: `Failed to look up company workspace: ${sanitizeDbError(cErr.message)}`,
      });
      return;
    }

    if (!matchedComp) {
      res.status(404).json({
        error: `No company named "${companyName}" is registered yet. Check the exact company name or ask your manager to create the workspace first.`,
      });
      return;
    }

    const comp = mapCompany(matchedComp as Record<string, unknown>);
    const newEmpId = `usr-emp-${Date.now()}`;

    const { error: insErr } = await sb.from('users').insert({
      id: newEmpId,
      user_id: cleanUserId,
      password_hash: hashPassword(body.password),
      role: 'EMPLOYEE',
      full_name: body.fullName.trim(),
      employee_id: body.employeeId.trim(),
      designation: body.designation.trim(),
      company_id: comp.id,
      company_name: comp.name,
      company_email: body.companyEmail.trim(),
      personal_email: body.personalEmail.trim(),
      status: 'PENDING',
      registration_date: todayISO(),
      notification_prefs: {
        taskAssignments: true,
        deadlineReminders: true,
        meetingAlerts: true,
        approvalUpdates: true,
        weeklyDigest: false,
      },
    });

    if (insErr) {
      console.error('Register employee insert error:', insErr);
      res.status(500).json({
        error: `Failed to submit registration: ${sanitizeDbError(insErr.message)}`,
      });
      return;
    }

    const { data: mgrs } = await sb
      .from('users')
      .select('id')
      .eq('company_id', comp.id)
      .eq('role', 'MANAGER');

    if (mgrs && mgrs.length > 0) {
      await sb.from('notifications').insert(
        mgrs.map((m) => ({
          id: `not-${Date.now()}-${String((m as Record<string, unknown>).id)}`,
          company_id: comp.id,
          recipient_id: String((m as Record<string, unknown>).id),
          title: 'New Employee Approval Request',
          message: `${body.fullName.trim()} (${body.designation.trim()}, ${body.employeeId.trim()}) requested to join ${comp.name}.`,
          category: 'APPROVAL',
          created_at: nowTimestamp(),
          read: false,
          target_section: 'employees',
        }))
      );
    }

    await sb.from('activities').insert({
      id: `act-${Date.now()}`,
      company_id: comp.id,
      actor_name: body.fullName.trim(),
      actor_id: newEmpId,
      action: 'submitted employee registration for',
      target: comp.name,
      timestamp: nowTimestamp(),
    });

    res.json({ ok: true });
  }));

  // Hydrate role-scoped workspace
  app.get('/api/workspace', requireAuth, asyncWrap(async (req: AuthedRequest, res: Response) => {
    const sb = req.supabase!;
    const user = req.authUser!;
    const cid = user.companyId;
    const isManager = user.role === 'MANAGER';

    const [
      compRes,
      usersRes,
      meetingsRes,
      transcriptsRes,
      analysesRes,
      extractedRes,
      tasksRes,
      notifsRes,
      actsRes,
      chatRes,
    ] = await Promise.all([
      sb.from('companies').select('*').eq('id', cid),
      sb.from('users').select('*').eq('company_id', cid),
      sb.from('meetings').select('*').eq('company_id', cid).order('date', { ascending: false }),
      sb.from('transcripts').select('*').eq('company_id', cid),
      sb.from('ai_analyses').select('*').eq('company_id', cid),
      sb.from('ai_extracted_tasks').select('*'),
      isManager
        ? sb.from('tasks').select('*').eq('company_id', cid).order('assigned_date', { ascending: false })
        : sb
            .from('tasks')
            .select('*')
            .eq('company_id', cid)
            .eq('assigned_to_id', user.id)
            .order('assigned_date', { ascending: false }),
      sb
        .from('notifications')
        .select('*')
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false }),
      sb
        .from('activities')
        .select('*')
        .eq('company_id', cid)
        .order('timestamp', { ascending: false })
        .limit(40),
      sb
        .from('chat_messages')
        .select('*')
        .eq('user_id', user.id)
        .order('timestamp', { ascending: true }),
    ]);

    const companies = (compRes.data || []).map((r) => mapCompany(r as Record<string, unknown>));
    const allUsers = (usersRes.data || []).map((r) => mapUser(r as Record<string, unknown>));

    const users = isManager
      ? allUsers
      : allUsers
          .filter((u) => u.id === user.id || u.role === 'MANAGER' || u.status === 'APPROVED')
          .map((u) =>
            u.id === user.id
              ? u
              : {
                  ...u,
                  personalEmail: '',
                }
          );

    const allMeetings = (meetingsRes.data || []).map((r) =>
      mapMeeting(r as Record<string, unknown>)
    );
    const meetings = isManager
      ? allMeetings
      : allMeetings.filter(
          (m) => m.status !== 'CANCELLED' && m.participantIds.includes(user.id)
        );
    const allowedMeetingIds = new Set(meetings.map((m) => m.id));

    const transcripts = (transcriptsRes.data || [])
      .map((r) => mapTranscript(r as Record<string, unknown>))
      .filter((t) => isManager || allowedMeetingIds.has(t.meetingId));

    const extractedByAnalysis: Record<string, AIExtractedTask[]> = {};
    (extractedRes.data || []).forEach((r) => {
      const row = r as Record<string, unknown>;
      const aid = String(row.analysis_id);
      if (!extractedByAnalysis[aid]) extractedByAnalysis[aid] = [];
      extractedByAnalysis[aid].push(mapExtractedTask(row));
    });

    const aiAnalyses: AIAnalysisReport[] = (analysesRes.data || [])
      .map((r) => {
        const row = r as Record<string, unknown>;
        const id = String(row.id);
        return {
          id,
          meetingId: String(row.meeting_id),
          companyId: String(row.company_id),
          generatedAt: String(row.generated_at),
          summary: String(row.summary),
          discussionPoints: Array.isArray(row.discussion_points)
            ? (row.discussion_points as string[])
            : [],
          decisionsMade: Array.isArray(row.decisions_made)
            ? (row.decisions_made as string[])
            : [],
          suggestedTasks: isManager ? extractedByAnalysis[id] || [] : [],
        };
      })
      .filter((a) => isManager || allowedMeetingIds.has(a.meetingId));

    const tasks = (tasksRes.data || []).map((r) => mapTask(r as Record<string, unknown>));
    const notifications = (notifsRes.data || []).map((r) =>
      mapNotification(r as Record<string, unknown>)
    );
    const activities = (actsRes.data || [])
      .map((r) => mapActivity(r as Record<string, unknown>))
      .filter((a) => isManager || a.actorId === user.id);

    const chatMessages = (chatRes.data || []).map((r) =>
      mapChat(r as Record<string, unknown>)
    );

    res.json({
      companies,
      users,
      meetings,
      transcripts,
      aiAnalyses,
      tasks,
      notifications,
      activities,
      chatHistories: { [user.id]: chatMessages },
      currentUserId: user.id,
    });
  }));

  // Manager: Approve / Decline Employee
  app.patch(
    '/api/employees/:id/status',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const targetId = String(req.params.id);
      const { status } = (req.body || {}) as { status?: 'APPROVED' | 'REJECTED' };

      if (status !== 'APPROVED' && status !== 'REJECTED') {
        res.status(400).json({ error: 'Invalid status.' });
        return;
      }

      const { data: empRow } = await sb
        .from('users')
        .select('*')
        .eq('id', targetId)
        .eq('company_id', mgr.companyId)
        .eq('role', 'EMPLOYEE')
        .maybeSingle();

      if (!empRow) {
        res.status(404).json({ error: 'Employee not found.' });
        return;
      }
      const emp = mapUser(empRow as Record<string, unknown>);

      await sb
        .from('users')
        .update({ status })
        .eq('id', targetId)
        .eq('company_id', mgr.companyId);

      if (status === 'APPROVED') {
        await sb.from('notifications').insert({
          id: `not-${Date.now()}`,
          company_id: mgr.companyId,
          recipient_id: emp.id,
          title: 'Account Approved',
          message: `Welcome to ${mgr.companyName}! Your employee account was approved by ${mgr.fullName}.`,
          category: 'APPROVAL',
          created_at: nowTimestamp(),
          read: false,
          target_section: 'overview',
        });
      }

      await sb.from('activities').insert({
        id: `act-${Date.now()}`,
        company_id: mgr.companyId,
        actor_name: mgr.fullName,
        actor_id: mgr.id,
        action:
          status === 'APPROVED'
            ? 'approved employee registration for'
            : 'declined registration for',
        target: emp.fullName,
        timestamp: nowTimestamp(),
      });

      res.json({ ok: true });
    })
  );

  // Manager: Meetings CRUD & Live session completion
  app.post(
    '/api/meetings',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const body = (req.body || {}) as Partial<Meeting>;

      if (!body.title?.trim() || !body.date || !body.startTime || !body.endTime) {
        res.status(400).json({ error: 'Title, date, startTime, and endTime are required.' });
        return;
      }

      const meetingId = `mtg-${Date.now()}`;
      const participantIds = Array.isArray(body.participantIds)
        ? body.participantIds
        : [];

      const { data, error } = await sb
        .from('meetings')
        .insert({
          id: meetingId,
          company_id: mgr.companyId,
          title: body.title.trim(),
          description: (body.description || '').trim(),
          date: body.date,
          start_time: body.startTime,
          end_time: body.endTime,
          participant_ids: participantIds,
          agenda: (body.agenda || '').trim(),
          status: 'UPCOMING',
          created_by: mgr.id,
          rsvp_sent: false,
          created_at: todayISO(),
        })
        .select('*')
        .single();

      if (error || !data) {
        res.status(500).json({ error: 'Failed to schedule meeting.' });
        return;
      }

      if (participantIds.length > 0) {
        await sb.from('notifications').insert(
          participantIds.map((pid) => ({
            id: `not-${Date.now()}-${pid}`,
            company_id: mgr.companyId,
            recipient_id: pid,
            title: 'Upcoming Meeting Scheduled',
            message: `${mgr.fullName} scheduled "${body.title!.trim()}" on ${body.date} at ${body.startTime}.`,
            category: 'MEETING',
            created_at: nowTimestamp(),
            read: false,
            target_section: 'meetings',
          }))
        );
      }

      await sb.from('activities').insert({
        id: `act-${Date.now()}`,
        company_id: mgr.companyId,
        actor_name: mgr.fullName,
        actor_id: mgr.id,
        action: 'scheduled meeting',
        target: body.title.trim(),
        timestamp: nowTimestamp(),
      });

      res.json({ meeting: mapMeeting(data as Record<string, unknown>) });
    })
  );

  app.patch(
    '/api/meetings/:id',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const id = String(req.params.id);
      const patch = (req.body || {}) as Partial<Meeting>;

      const dbPatch: Record<string, unknown> = {};
      if (patch.title !== undefined) dbPatch.title = patch.title;
      if (patch.description !== undefined) dbPatch.description = patch.description;
      if (patch.date !== undefined) dbPatch.date = patch.date;
      if (patch.startTime !== undefined) dbPatch.start_time = patch.startTime;
      if (patch.endTime !== undefined) dbPatch.end_time = patch.endTime;
      if (patch.participantIds !== undefined)
        dbPatch.participant_ids = patch.participantIds;
      if (patch.agenda !== undefined) dbPatch.agenda = patch.agenda;
      if (patch.status !== undefined) dbPatch.status = patch.status;
      if (patch.rsvpSent !== undefined) dbPatch.rsvp_sent = patch.rsvpSent;
      if (patch.notes !== undefined) dbPatch.notes = patch.notes;
      if (patch.durationMinutes !== undefined)
        dbPatch.duration_minutes = patch.durationMinutes;

      const { error } = await sb
        .from('meetings')
        .update(dbPatch)
        .eq('id', id)
        .eq('company_id', mgr.companyId);

      if (error) {
        res.status(500).json({ error: 'Failed to update meeting.' });
        return;
      }
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/meetings/:id/complete',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const meetingId = String(req.params.id);
      const { durationMinutes, notes, transcriptText, hasRecording } = (req.body || {}) as {
        durationMinutes: number;
        notes: string;
        transcriptText: string;
        hasRecording: boolean;
      };

      const { data: mtgRow } = await sb
        .from('meetings')
        .select('*')
        .eq('id', meetingId)
        .eq('company_id', mgr.companyId)
        .maybeSingle();

      if (!mtgRow) {
        res.status(404).json({ error: 'Meeting not found.' });
        return;
      }
      const mtg = mapMeeting(mtgRow as Record<string, unknown>);
      const dur = Math.max(1, Number(durationMinutes || 1));

      await sb
        .from('meetings')
        .update({
          status: 'COMPLETED',
          duration_minutes: dur,
          notes: notes || '',
        })
        .eq('id', meetingId)
        .eq('company_id', mgr.companyId);

      const defaultContent =
        (transcriptText || '').trim() ||
        `[00:00:05] ${mgr.fullName}: Meeting started for "${mtg.title}".\n[00:01:20] ${mgr.fullName}: Reviewed agenda items:\n${mtg.agenda}\n[00:03:45] ${mgr.fullName}: Notes captured — ${
          notes || 'Team aligned on next action items and timelines.'
        }`;

      const { data: existingTr } = await sb
        .from('transcripts')
        .select('id')
        .eq('meeting_id', meetingId)
        .maybeSingle();

      if (existingTr) {
        await sb
          .from('transcripts')
          .update({
            content: defaultContent,
            duration_label: `${dur}m 00s`,
            has_recording: Boolean(hasRecording),
            updated_at: nowTimestamp(),
          })
          .eq('meeting_id', meetingId);
      } else {
        await sb.from('transcripts').insert({
          id: `tr-${Date.now()}`,
          meeting_id: meetingId,
          company_id: mgr.companyId,
          content: defaultContent,
          duration_label: `${dur}m 00s`,
          has_recording: Boolean(hasRecording),
          updated_at: nowTimestamp(),
        });
      }

      await sb.from('activities').insert({
        id: `act-${Date.now()}`,
        company_id: mgr.companyId,
        actor_name: mgr.fullName,
        actor_id: mgr.id,
        action: 'completed meeting and saved transcript for',
        target: mtg.title,
        timestamp: nowTimestamp(),
      });

      res.json({ ok: true });
    })
  );

  app.post(
    '/api/meetings/delete',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const { ids, deleteAll } = (req.body || {}) as {
        ids?: string[];
        deleteAll?: boolean;
      };

      if (deleteAll) {
        const { error } = await sb
          .from('meetings')
          .delete()
          .eq('company_id', mgr.companyId);

        if (error) {
          res.status(500).json({ error: 'Failed to delete all meetings.' });
          return;
        }

        await sb.from('activities').insert({
          id: `act-${Date.now()}`,
          company_id: mgr.companyId,
          actor_name: mgr.fullName,
          actor_id: mgr.id,
          action: 'deleted all',
          target: 'company meetings',
          timestamp: nowTimestamp(),
        });

        res.json({ ok: true, deletedAll: true });
        return;
      }

      const cleanIds = Array.isArray(ids)
        ? ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        : [];

      if (cleanIds.length === 0) {
        res.status(400).json({ error: 'Select at least one meeting to delete.' });
        return;
      }

      const { error } = await sb
        .from('meetings')
        .delete()
        .eq('company_id', mgr.companyId)
        .in('id', cleanIds);

      if (error) {
        res.status(500).json({ error: 'Failed to delete selected meetings.' });
        return;
      }

      await sb.from('activities').insert({
        id: `act-${Date.now()}`,
        company_id: mgr.companyId,
        actor_name: mgr.fullName,
        actor_id: mgr.id,
        action: 'deleted',
        target: `${cleanIds.length} meeting${cleanIds.length === 1 ? '' : 's'}`,
        timestamp: nowTimestamp(),
      });

      res.json({ ok: true, deletedCount: cleanIds.length });
    })
  );

  // Transcripts
  app.put(
    '/api/transcripts/:meetingId',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const meetingId = String(req.params.meetingId);
      const { content } = (req.body || {}) as { content?: string };

      const { data: mtgRow } = await sb
        .from('meetings')
        .select('*')
        .eq('id', meetingId)
        .eq('company_id', mgr.companyId)
        .maybeSingle();

      if (!mtgRow) {
        res.status(404).json({ error: 'Meeting not found.' });
        return;
      }

      const { data: existing } = await sb
        .from('transcripts')
        .select('id')
        .eq('meeting_id', meetingId)
        .maybeSingle();

      if (existing) {
        await sb
          .from('transcripts')
          .update({ content: content || '', updated_at: nowTimestamp() })
          .eq('meeting_id', meetingId);
      } else {
        await sb.from('transcripts').insert({
          id: `tr-${Date.now()}`,
          meeting_id: meetingId,
          company_id: mgr.companyId,
          content: content || '',
          duration_label: `${
            (mtgRow as Record<string, unknown>).duration_minutes || 30
          }m 00s`,
          has_recording: false,
          updated_at: nowTimestamp(),
        });
      }

      res.json({ ok: true });
    })
  );

  app.post(
    '/api/transcripts/delete',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const { ids, deleteAll } = (req.body || {}) as {
        ids?: string[];
        deleteAll?: boolean;
      };

      if (deleteAll) {
        const { error: trErr } = await sb
          .from('transcripts')
          .delete()
          .eq('company_id', mgr.companyId);

        if (trErr) {
          res.status(500).json({ error: 'Failed to delete all transcripts.' });
          return;
        }

        await sb.from('ai_analyses').delete().eq('company_id', mgr.companyId);

        await sb.from('activities').insert({
          id: `act-${Date.now()}`,
          company_id: mgr.companyId,
          actor_name: mgr.fullName,
          actor_id: mgr.id,
          action: 'deleted all',
          target: 'meeting transcripts',
          timestamp: nowTimestamp(),
        });

        res.json({ ok: true, deletedAll: true });
        return;
      }

      const cleanIds = Array.isArray(ids)
        ? ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        : [];

      if (cleanIds.length === 0) {
        res.status(400).json({ error: 'Select at least one transcript to delete.' });
        return;
      }

      const { data: matchingRows } = await sb
        .from('transcripts')
        .select('id, meeting_id')
        .eq('company_id', mgr.companyId)
        .in('id', cleanIds);

      const { error: trErr } = await sb
        .from('transcripts')
        .delete()
        .eq('company_id', mgr.companyId)
        .in('id', cleanIds);

      if (trErr) {
        res.status(500).json({ error: 'Failed to delete selected transcripts.' });
        return;
      }

      const meetingIds = (matchingRows || [])
        .map((r) => String((r as Record<string, unknown>).meeting_id || ''))
        .filter(Boolean);

      if (meetingIds.length > 0) {
        await sb
          .from('ai_analyses')
          .delete()
          .eq('company_id', mgr.companyId)
          .in('meeting_id', meetingIds);
      }

      await sb.from('activities').insert({
        id: `act-${Date.now()}`,
        company_id: mgr.companyId,
        actor_name: mgr.fullName,
        actor_id: mgr.id,
        action: 'deleted',
        target: `${cleanIds.length} transcript${cleanIds.length === 1 ? '' : 's'}`,
        timestamp: nowTimestamp(),
      });

      res.json({ ok: true, deletedCount: cleanIds.length });
    })
  );

  // AI Analysis persistence
  app.post(
    '/api/ai-analyses',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const report = (req.body || {}) as AIAnalysisReport;

      if (!report?.meetingId || !report.summary) {
        res.status(400).json({ error: 'Invalid AI analysis payload.' });
        return;
      }

      const { data: mtg } = await sb
        .from('meetings')
        .select('id, title')
        .eq('id', report.meetingId)
        .eq('company_id', mgr.companyId)
        .maybeSingle();
      if (!mtg) {
        res.status(404).json({ error: 'Meeting not found.' });
        return;
      }

      await sb.from('ai_analyses').delete().eq('meeting_id', report.meetingId);

      await sb.from('ai_analyses').insert({
        id: report.id,
        meeting_id: report.meetingId,
        company_id: mgr.companyId,
        generated_at: report.generatedAt,
        summary: report.summary,
        discussion_points: report.discussionPoints || [],
        decisions_made: report.decisionsMade || [],
      });

      if (report.suggestedTasks && report.suggestedTasks.length > 0) {
        await sb.from('ai_extracted_tasks').insert(
          report.suggestedTasks.map((t) => ({
            id: t.id,
            analysis_id: report.id,
            meeting_id: report.meetingId,
            title: t.title,
            description: t.description,
            suggested_employee_id: t.suggestedEmployeeId,
            priority: t.priority,
            suggested_deadline: t.suggestedDeadline,
            meeting_reference: t.meetingReference,
            approved: Boolean(t.approved),
            assigned: Boolean(t.assigned),
            assigned_task_id: t.assignedTaskId || null,
          }))
        );
      }

      await sb.from('activities').insert({
        id: `act-${Date.now()}`,
        company_id: mgr.companyId,
        actor_name: mgr.fullName,
        actor_id: mgr.id,
        action: 'ran AI task analysis on',
        target: String((mtg as Record<string, unknown>).title),
        timestamp: nowTimestamp(),
      });

      res.json({ ok: true });
    })
  );

  app.patch(
    '/api/ai-tasks/:taskId',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const taskId = String(req.params.taskId);
      const patch = (req.body || {}) as Partial<AIExtractedTask>;

      const { data: item } = await sb
        .from('ai_extracted_tasks')
        .select('*, ai_analyses!inner(company_id)')
        .eq('id', taskId)
        .maybeSingle();

      if (!item || (item as { ai_analyses?: { company_id?: string } }).ai_analyses?.company_id !== mgr.companyId) {
        res.status(404).json({ error: 'Suggested task not found.' });
        return;
      }

      const dbPatch: Record<string, unknown> = {};
      if (patch.title !== undefined) dbPatch.title = patch.title;
      if (patch.description !== undefined) dbPatch.description = patch.description;
      if (patch.suggestedEmployeeId !== undefined)
        dbPatch.suggested_employee_id = patch.suggestedEmployeeId;
      if (patch.priority !== undefined) dbPatch.priority = patch.priority;
      if (patch.suggestedDeadline !== undefined)
        dbPatch.suggested_deadline = patch.suggestedDeadline;
      if (patch.approved !== undefined) dbPatch.approved = patch.approved;

      await sb.from('ai_extracted_tasks').update(dbPatch).eq('id', taskId);
      res.json({ ok: true });
    })
  );

  app.delete(
    '/api/ai-tasks/:taskId',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const taskId = String(req.params.taskId);

      const { data: item } = await sb
        .from('ai_extracted_tasks')
        .select('id, ai_analyses!inner(company_id)')
        .eq('id', taskId)
        .maybeSingle();

      if (!item || (item as { ai_analyses?: { company_id?: string } }).ai_analyses?.company_id !== mgr.companyId) {
        res.status(404).json({ error: 'Suggested task not found.' });
        return;
      }

      await sb.from('ai_extracted_tasks').delete().eq('id', taskId);
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/ai-tasks/:taskId/assign',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const taskId = String(req.params.taskId);

      const { data: item } = await sb
        .from('ai_extracted_tasks')
        .select('*, ai_analyses!inner(company_id)')
        .eq('id', taskId)
        .maybeSingle();

      if (!item || (item as { ai_analyses?: { company_id?: string } }).ai_analyses?.company_id !== mgr.companyId) {
        res.status(404).json({ error: 'Suggested task not found.' });
        return;
      }

      const extracted = mapExtractedTask(item as Record<string, unknown>);
      if (!extracted.approved || extracted.assigned) {
        res.status(400).json({ error: 'Task must be approved and not yet assigned.' });
        return;
      }

      const newTaskId = `tsk-${Date.now()}`;
      await sb.from('tasks').insert({
        id: newTaskId,
        company_id: mgr.companyId,
        title: extracted.title,
        description: extracted.description,
        assigned_to_id: extracted.suggestedEmployeeId,
        assigned_by_id: mgr.id,
        priority: extracted.priority,
        assigned_date: todayISO(),
        deadline: extracted.suggestedDeadline,
        status: 'PENDING',
        related_meeting_id: extracted.meetingId,
        related_meeting_title: extracted.meetingReference,
        updated_at: todayISO(),
      });

      await sb
        .from('ai_extracted_tasks')
        .update({ assigned: true, assigned_task_id: newTaskId })
        .eq('id', taskId);

      const { data: assignee } = await sb
        .from('users')
        .select('full_name')
        .eq('id', extracted.suggestedEmployeeId)
        .maybeSingle();

      await sb.from('notifications').insert({
        id: `not-${Date.now()}`,
        company_id: mgr.companyId,
        recipient_id: extracted.suggestedEmployeeId,
        title: 'New Task Assigned',
        message: `${mgr.fullName} assigned you "${extracted.title}" (Due ${extracted.suggestedDeadline}).`,
        category: 'TASK',
        created_at: nowTimestamp(),
        read: false,
        target_section: 'tasks',
      });

      await sb.from('activities').insert({
        id: `act-${Date.now()}`,
        company_id: mgr.companyId,
        actor_name: mgr.fullName,
        actor_id: mgr.id,
        action: `assigned "${extracted.title}" to`,
        target: assignee
          ? String((assignee as Record<string, unknown>).full_name)
          : 'Team Member',
        timestamp: nowTimestamp(),
      });

      res.json({ ok: true, assignedTaskId: newTaskId });
    })
  );

  // Tasks CRUD
  app.post(
    '/api/tasks',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const body = (req.body || {}) as {
        title: string;
        description: string;
        assignedToId: string;
        priority: TaskPriority;
        deadline: string;
        relatedMeetingId?: string;
      };

      if (!body.title?.trim() || !body.assignedToId || !body.deadline) {
        res.status(400).json({ error: 'Title, assignee, and deadline are required.' });
        return;
      }

      let relatedMeetingTitle: string | null = null;
      if (body.relatedMeetingId) {
        const { data: mtg } = await sb
          .from('meetings')
          .select('title')
          .eq('id', body.relatedMeetingId)
          .eq('company_id', mgr.companyId)
          .maybeSingle();
        if (mtg) relatedMeetingTitle = String((mtg as Record<string, unknown>).title);
      }

      const { data: assignee } = await sb
        .from('users')
        .select('full_name')
        .eq('id', body.assignedToId)
        .eq('company_id', mgr.companyId)
        .maybeSingle();

      if (!assignee) {
        res.status(400).json({ error: 'Assignee does not belong to your company.' });
        return;
      }

      const taskId = `tsk-${Date.now()}`;
      await sb.from('tasks').insert({
        id: taskId,
        company_id: mgr.companyId,
        title: body.title.trim(),
        description: (body.description || '').trim(),
        assigned_to_id: body.assignedToId,
        assigned_by_id: mgr.id,
        priority: body.priority || 'MEDIUM',
        assigned_date: todayISO(),
        deadline: body.deadline,
        status: 'PENDING',
        related_meeting_id: body.relatedMeetingId || null,
        related_meeting_title: relatedMeetingTitle,
        updated_at: todayISO(),
      });

      await sb.from('notifications').insert({
        id: `not-${Date.now()}`,
        company_id: mgr.companyId,
        recipient_id: body.assignedToId,
        title: 'New Task Assigned',
        message: `${mgr.fullName} assigned you "${body.title.trim()}" (Due ${body.deadline}).`,
        category: 'TASK',
        created_at: nowTimestamp(),
        read: false,
        target_section: 'tasks',
      });

      await sb.from('activities').insert({
        id: `act-${Date.now()}`,
        company_id: mgr.companyId,
        actor_name: mgr.fullName,
        actor_id: mgr.id,
        action: `created task "${body.title.trim()}" for`,
        target: String((assignee as Record<string, unknown>).full_name),
        timestamp: nowTimestamp(),
      });

      res.json({ ok: true, id: taskId });
    })
  );

  app.patch(
    '/api/tasks/:id',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const id = String(req.params.id);
      const patch = (req.body || {}) as Partial<TaskItem>;

      const dbPatch: Record<string, unknown> = { updated_at: todayISO() };
      if (patch.title !== undefined) dbPatch.title = patch.title;
      if (patch.description !== undefined) dbPatch.description = patch.description;
      if (patch.assignedToId !== undefined) dbPatch.assigned_to_id = patch.assignedToId;
      if (patch.priority !== undefined) dbPatch.priority = patch.priority;
      if (patch.deadline !== undefined) dbPatch.deadline = patch.deadline;
      if (patch.status !== undefined) dbPatch.status = patch.status;
      if (patch.relatedMeetingId !== undefined)
        dbPatch.related_meeting_id = patch.relatedMeetingId || null;
      if (patch.relatedMeetingTitle !== undefined)
        dbPatch.related_meeting_title = patch.relatedMeetingTitle || null;

      await sb
        .from('tasks')
        .update(dbPatch)
        .eq('id', id)
        .eq('company_id', mgr.companyId);

      res.json({ ok: true });
    })
  );

  app.delete(
    '/api/tasks/:id',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const id = String(req.params.id);

      await sb.from('tasks').delete().eq('id', id).eq('company_id', mgr.companyId);
      res.json({ ok: true });
    })
  );

  // Employee: update own task status
  app.patch(
    '/api/tasks/:id/status',
    requireAuth,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const user = req.authUser!;
      const id = String(req.params.id);
      const { status } = (req.body || {}) as { status?: TaskStatus };

      if (!status || !['PENDING', 'IN_PROGRESS', 'COMPLETED'].includes(status)) {
        res.status(400).json({ error: 'Invalid status.' });
        return;
      }

      const { data: taskRow } = await sb
        .from('tasks')
        .select('*')
        .eq('id', id)
        .eq('company_id', user.companyId)
        .maybeSingle();

      if (!taskRow) {
        res.status(404).json({ error: 'Task not found.' });
        return;
      }

      const task = mapTask(taskRow as Record<string, unknown>);
      if (user.role === 'EMPLOYEE' && task.assignedToId !== user.id) {
        res.status(403).json({ error: 'You can only update your own assigned tasks.' });
        return;
      }

      await sb
        .from('tasks')
        .update({ status, updated_at: todayISO() })
        .eq('id', id)
        .eq('company_id', user.companyId);

      if (status === 'COMPLETED' && user.role === 'EMPLOYEE') {
        const { data: mgrs } = await sb
          .from('users')
          .select('id')
          .eq('company_id', user.companyId)
          .eq('role', 'MANAGER');

        if (mgrs && mgrs.length > 0) {
          await sb.from('notifications').insert(
            mgrs.map((m) => ({
              id: `not-${Date.now()}-${String((m as Record<string, unknown>).id)}`,
              company_id: user.companyId,
              recipient_id: String((m as Record<string, unknown>).id),
              title: `Task Completed by ${user.fullName}`,
              message: `${user.fullName} marked "${task.title}" as Completed.`,
              category: 'COMPLETION',
              created_at: nowTimestamp(),
              read: false,
              target_section: 'tasks',
            }))
          );
        }
      }

      await sb.from('activities').insert({
        id: `act-${Date.now()}`,
        company_id: user.companyId,
        actor_name: user.fullName,
        actor_id: user.id,
        action: `updated task status to ${status.replace('_', ' ')}:`,
        target: task.title,
        timestamp: nowTimestamp(),
      });

      res.json({ ok: true });
    })
  );

  // Notifications
  app.patch(
    '/api/notifications/:id/read',
    requireAuth,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const user = req.authUser!;
      await sb
        .from('notifications')
        .update({ read: true })
        .eq('id', String(req.params.id))
        .eq('recipient_id', user.id);
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/notifications/read-all',
    requireAuth,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const user = req.authUser!;
      await sb
        .from('notifications')
        .update({ read: true })
        .eq('recipient_id', user.id);
      res.json({ ok: true });
    })
  );

  // Assistant Chat Messages
  app.post(
    '/api/chat',
    requireAuth,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const user = req.authUser!;
      const { userMessage, assistantMessage } = (req.body || {}) as {
        userMessage: ChatMessage;
        assistantMessage: ChatMessage;
      };

      await sb.from('chat_messages').insert([
        {
          id: userMessage.id,
          user_id: user.id,
          company_id: user.companyId,
          sender: 'USER',
          text: userMessage.text,
          timestamp: userMessage.timestamp,
        },
        {
          id: assistantMessage.id,
          user_id: user.id,
          company_id: user.companyId,
          sender: 'ASSISTANT',
          text: assistantMessage.text,
          timestamp: assistantMessage.timestamp,
        },
      ]);

      res.json({ ok: true });
    })
  );

  app.delete(
    '/api/chat',
    requireAuth,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const user = req.authUser!;
      await sb.from('chat_messages').delete().eq('user_id', user.id);
      res.json({ ok: true });
    })
  );

  // Profile & Settings
  app.patch(
    '/api/profile',
    requireAuth,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const user = req.authUser!;
      const patch = (req.body || {}) as {
        fullName?: string;
        designation?: string;
        companyEmail?: string;
        personalEmail?: string;
        avatarUrl?: string;
        notificationPrefs?: NotificationPrefs;
      };

      const dbPatch: Record<string, unknown> = {};
      if (patch.fullName !== undefined) dbPatch.full_name = patch.fullName;
      if (patch.designation !== undefined) dbPatch.designation = patch.designation;
      if (patch.companyEmail !== undefined)
        dbPatch.company_email = patch.companyEmail;
      if (patch.personalEmail !== undefined)
        dbPatch.personal_email = patch.personalEmail;
      if (patch.avatarUrl !== undefined) dbPatch.avatar_url = patch.avatarUrl;
      if (patch.notificationPrefs !== undefined)
        dbPatch.notification_prefs = patch.notificationPrefs;

      await sb.from('users').update(dbPatch).eq('id', user.id);
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/profile/password',
    requireAuth,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const user = req.authUser!;
      const { currentPassword, newPassword } = (req.body || {}) as {
        currentPassword?: string;
        newPassword?: string;
      };

      if (!currentPassword || !newPassword || newPassword.length < 6) {
        res.status(400).json({ error: 'New password must be at least 6 characters.' });
        return;
      }

      const { data } = await sb
        .from('users')
        .select('password_hash')
        .eq('id', user.id)
        .single();

      if (
        !data ||
        !verifyPassword(
          currentPassword,
          String((data as Record<string, unknown>).password_hash || '')
        )
      ) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }

      await sb
        .from('users')
        .update({ password_hash: hashPassword(newPassword) })
        .eq('id', user.id);

      res.json({ ok: true });
    })
  );

  app.patch(
    '/api/company',
    requireAuth,
    requireManager,
    asyncWrap(async (req: AuthedRequest, res: Response) => {
      const sb = req.supabase!;
      const mgr = req.authUser!;
      const patch = (req.body || {}) as {
        name?: string;
        registrationId?: string;
        industry?: string;
      };

      const dbPatch: Record<string, unknown> = {};
      if (patch.name !== undefined) dbPatch.name = patch.name;
      if (patch.registrationId !== undefined)
        dbPatch.registration_id = patch.registrationId;
      if (patch.industry !== undefined) dbPatch.industry = patch.industry;

      await sb.from('companies').update(dbPatch).eq('id', mgr.companyId);
      if (patch.name) {
        await sb
          .from('users')
          .update({ company_name: patch.name })
          .eq('company_id', mgr.companyId);
      }

      res.json({ ok: true });
    })
  );

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled API error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        error: 'Unexpected workspace server error. Please try again.',
      });
    }
  });

  return app;
}

let cachedApp: express.Express | null = null;

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    if (!cachedApp) {
      cachedApp = createApiApp();
    }

    const urlObj = new URL(req.url || '/', 'http://localhost');
    const reqQuery = (
      req as Request & { query?: Record<string, string | string[] | undefined> }
    ).query;
    const rawQueryPath = urlObj.searchParams.get('__path') ?? reqQuery?.__path;
    const routedPath = Array.isArray(rawQueryPath)
      ? rawQueryPath[0]
      : rawQueryPath ?? null;

    if (routedPath !== null) {
      urlObj.searchParams.delete('__path');
      const qs = urlObj.searchParams.toString();
      const cleanPath = routedPath.replace(/^\/+/, '');
      req.url = `/api/${cleanPath}${qs ? `?${qs}` : ''}`;
    } else if (urlObj.pathname === '/api/index') {
      const qs = urlObj.searchParams.toString();
      req.url = `/api${qs ? `?${qs}` : ''}`;
    } else if (req.url && !req.url.startsWith('/api')) {
      req.url = `/api${req.url.startsWith('/') ? req.url : `/${req.url}`}`;
    }

    await new Promise<void>((resolve) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      cachedApp!(req, res);
    });
  } catch (err) {
    console.error('Serverless API handler error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        error: 'Unable to process workspace request on the server.',
      });
    }
  }
}
