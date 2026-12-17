import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  AIAnalysisReport,
  AIExtractedTask,
  ChatMessage,
  Meeting,
  MeetFlowState,
  NavSection,
  NotificationPrefs,
  TaskItem,
  TaskPriority,
  TaskStatus,
  User,
  UserRole,
} from '../types';
import { simulateAIAnalysis } from '../utils/aiSimulator';
import { generateSimulatedAssistantReply } from '../utils/assistantSimulator';
import { getNowTimestamp, getTodayISO } from '../utils/dateUtils';

const EMPTY_STATE: MeetFlowState = {
  companies: [],
  users: [],
  meetings: [],
  transcripts: [],
  aiAnalyses: [],
  tasks: [],
  notifications: [],
  activities: [],
  chatHistories: {},
  currentUserId: null,
};

interface LoginResult {
  ok: boolean;
  error?: string;
  user?: User;
}

interface RegisterManagerInput {
  companyName: string;
  companyRegId?: string;
  fullName: string;
  designation: string;
  companyEmail: string;
  personalEmail: string;
  userId: string;
  password: string;
}

interface RegisterEmployeeInput {
  fullName: string;
  employeeId: string;
  designation: string;
  companyName: string;
  companyEmail: string;
  personalEmail: string;
  userId: string;
  password: string;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface MeetFlowContextValue {
  state: MeetFlowState;
  currentUser: User | null;
  authBooting: boolean;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  selectedMeetingId: string | null;
  setSelectedMeetingId: (id: string | null) => void;
  openScheduleModalOnMeetings: boolean;
  setOpenScheduleModalOnMeetings: (open: boolean) => void;
  openScheduleMeetingModal: () => void;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;

  // Auth
  login: (userId: string, password: string, role: UserRole) => Promise<LoginResult>;
  logout: () => Promise<void>;
  registerManager: (input: RegisterManagerInput) => Promise<ActionResult>;
  registerEmployee: (input: RegisterEmployeeInput) => Promise<ActionResult>;

  // Employees
  approveEmployee: (employeeUserId: string) => Promise<void>;
  rejectEmployee: (employeeUserId: string) => Promise<void>;

  // Meetings
  createMeeting: (
    data: Omit<Meeting, 'id' | 'companyId' | 'createdBy' | 'createdAt' | 'status'>
  ) => Promise<Meeting | null>;
  startInstantMeeting: (
    title: string,
    participantIds: string[],
    agenda?: string
  ) => Promise<void>;
  updateMeeting: (meetingId: string, patch: Partial<Meeting>) => Promise<void>;
  cancelMeeting: (meetingId: string) => Promise<void>;
  deleteMeetings: (meetingIds: string[], deleteAll?: boolean) => Promise<boolean>;
  startMeetingSession: (meetingId: string) => Promise<void>;
  completeMeetingSession: (
    meetingId: string,
    durationMinutes: number,
    notes: string,
    transcriptText: string,
    hasRecording: boolean
  ) => Promise<void>;

  // Transcripts
  saveTranscript: (meetingId: string, content: string) => Promise<void>;
  deleteTranscripts: (transcriptIds: string[], deleteAll?: boolean) => Promise<boolean>;

  // AI Analysis
  runAIAnalysis: (meetingId: string) => AIAnalysisReport | null;
  updateAIExtractedTask: (
    analysisId: string,
    taskId: string,
    patch: Partial<AIExtractedTask>
  ) => Promise<void>;
  removeAIExtractedTask: (analysisId: string, taskId: string) => Promise<void>;
  approveAIExtractedTask: (analysisId: string, taskId: string) => Promise<void>;
  assignAIExtractedTask: (analysisId: string, taskId: string) => Promise<void>;

  // Tasks
  createTask: (data: {
    title: string;
    description: string;
    assignedToId: string;
    priority: TaskPriority;
    deadline: string;
    relatedMeetingId?: string;
  }) => Promise<void>;
  updateTask: (taskId: string, patch: Partial<TaskItem>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  updateEmployeeTaskStatus: (taskId: string, status: TaskStatus) => Promise<void>;

  // Assistant
  sendAssistantMessage: (text: string) => Promise<void>;
  clearAssistantHistory: () => Promise<void>;

  // Notifications
  markNotificationRead: (notifId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Profile & Settings
  updateProfile: (patch: {
    fullName?: string;
    designation?: string;
    companyEmail?: string;
    personalEmail?: string;
    avatarUrl?: string;
  }) => Promise<void>;
  updateNotificationPrefs: (prefs: NotificationPrefs) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<ActionResult>;
  updateCompanyInfo: (patch: {
    name?: string;
    registrationId?: string;
    industry?: string;
  }) => Promise<void>;
}

const MeetFlowContext = createContext<MeetFlowContextValue | undefined>(undefined);

export const MeetFlowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<MeetFlowState>(EMPTY_STATE);
  const [authBooting, setAuthBooting] = useState(true);
  const tokenRef = useRef<string | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [openScheduleModalOnMeetings, setOpenScheduleModalOnMeetings] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      setToast({ message, type });
      window.setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3800);
    },
    []
  );

  const apiFetch = useCallback(async (url: string, init: RequestInit = {}) => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'MeetFlow',
      ...(init.headers as Record<string, string> | undefined),
    };
    if (tokenRef.current) {
      headers.Authorization = `Bearer ${tokenRef.current}`;
    }
    try {
      const res = await fetch(url, {
        ...init,
        credentials: 'include',
        headers,
      });
      const text = await res.text();
      let data: Record<string, any> = {};
      if (text) {
        try {
          const parsed = JSON.parse(text);
          if (parsed && typeof parsed === 'object') {
            data = parsed;
          }
        } catch {
          data = {};
        }
      }
      if (!res.ok && !data.error) {
        data = {
          ...data,
          error:
            res.status === 503
              ? 'Workspace service is temporarily unavailable.'
              : `Unable to reach workspace service (HTTP ${res.status}).`,
        };
      }
      return { ok: res.ok, status: res.status, data };
    } catch {
      return {
        ok: false,
        status: 0,
        data: { error: 'Network error. Please check your connection and try again.' },
      };
    }
  }, []);

  const fetchWorkspace = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    const res = await apiFetch('/api/workspace');
    if (res.ok && res.data && res.data.currentUserId) {
      setState(res.data as unknown as MeetFlowState);
      return { ok: true };
    }
    return {
      ok: false,
      error: res.data?.error || 'Could not load workspace data.',
    };
  }, [apiFetch]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const me = await apiFetch('/api/auth/me');
      if (mounted && me.ok && me.data?.user) {
        await fetchWorkspace();
      }
      if (mounted) setAuthBooting(false);
    })();
    return () => {
      mounted = false;
    };
  }, [apiFetch, fetchWorkspace]);

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) || null;

  const login = async (
    userId: string,
    password: string,
    role: UserRole
  ): Promise<LoginResult> => {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userId, password, role }),
    });
    if (!res.ok) {
      return { ok: false, error: res.data?.error || 'Unable to sign in.' };
    }
    tokenRef.current = res.data.token || null;
    const ws = await fetchWorkspace();
    if (!ws.ok) {
      tokenRef.current = null;
      return {
        ok: false,
        error: ws.error || 'Signed in, but failed to load your workspace.',
      };
    }
    setActiveNav('overview');
    setSelectedMeetingId(null);
    return { ok: true, user: res.data.user };
  };

  const logout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    tokenRef.current = null;
    setState(EMPTY_STATE);
    setActiveNav('overview');
    setSelectedMeetingId(null);
    setOpenScheduleModalOnMeetings(false);
  };

  const openScheduleMeetingModal = () => {
    setOpenScheduleModalOnMeetings(true);
    setActiveNav('meetings');
  };

  const registerManager = async (
    input: RegisterManagerInput
  ): Promise<ActionResult> => {
    const res = await apiFetch('/api/auth/register-manager', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      return { ok: false, error: res.data?.error || 'Could not create manager account.' };
    }
    return { ok: true };
  };

  const registerEmployee = async (
    input: RegisterEmployeeInput
  ): Promise<ActionResult> => {
    const res = await apiFetch('/api/auth/register-employee', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      return { ok: false, error: res.data?.error || 'Could not submit registration.' };
    }
    return { ok: true };
  };

  const approveEmployee = async (employeeUserId: string) => {
    const emp = state.users.find((u) => u.id === employeeUserId);
    const res = await apiFetch(`/api/employees/${employeeUserId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'APPROVED' }),
    });
    if (res.ok) {
      await fetchWorkspace();
      showToast(`${emp?.fullName || 'Employee'} has been approved.`);
    } else {
      showToast(res.data?.error || 'Failed to approve employee.', 'error');
    }
  };

  const rejectEmployee = async (employeeUserId: string) => {
    const emp = state.users.find((u) => u.id === employeeUserId);
    const res = await apiFetch(`/api/employees/${employeeUserId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'REJECTED' }),
    });
    if (res.ok) {
      await fetchWorkspace();
      showToast(`${emp?.fullName || 'Employee'} registration declined.`, 'info');
    } else {
      showToast(res.data?.error || 'Failed to decline employee.', 'error');
    }
  };

  const createMeeting = async (
    data: Omit<Meeting, 'id' | 'companyId' | 'createdBy' | 'createdAt' | 'status'>
  ): Promise<Meeting | null> => {
    const res = await apiFetch('/api/meetings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      showToast(res.data?.error || 'Failed to schedule meeting.', 'error');
      return null;
    }
    await fetchWorkspace();
    showToast(`Meeting "${data.title}" scheduled.`);
    return res.data.meeting as Meeting;
  };

  const startInstantMeeting = async (
    title: string,
    participantIds: string[],
    agenda = ''
  ) => {
    const now = new Date();
    const end = new Date(now.getTime() + 30 * 60 * 1000);
    const fmt = (d: Date) =>
      `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

    const res = await apiFetch('/api/meetings', {
      method: 'POST',
      body: JSON.stringify({
        title: title.trim() || 'Instant Team Sync',
        description: 'Instant live meeting session',
        date: getTodayISO(),
        startTime: fmt(now),
        endTime: fmt(end),
        participantIds,
        agenda: agenda.trim(),
      }),
    });

    if (!res.ok || !res.data?.meeting) {
      showToast(res.data?.error || 'Failed to start instant meeting.', 'error');
      return;
    }

    const created = res.data.meeting as Meeting;
    await startMeetingSession(created.id);
    showToast(`Instant meeting "${created.title}" started.`);
  };

  const updateMeeting = async (meetingId: string, patch: Partial<Meeting>) => {
    const res = await apiFetch(`/api/meetings/${meetingId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await fetchWorkspace();
      showToast('Meeting updated.');
    }
  };

  const cancelMeeting = async (meetingId: string) => {
    const mtg = state.meetings.find((m) => m.id === meetingId);
    const res = await apiFetch(`/api/meetings/${meetingId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'CANCELLED' }),
    });
    if (res.ok) {
      await fetchWorkspace();
      if (mtg) showToast(`Meeting "${mtg.title}" cancelled.`, 'info');
    }
  };

  const deleteMeetings = async (
    meetingIds: string[],
    deleteAll = false
  ): Promise<boolean> => {
    const res = await apiFetch('/api/meetings/delete', {
      method: 'POST',
      body: JSON.stringify({ ids: meetingIds, deleteAll }),
    });
    if (!res.ok) {
      showToast(res.data?.error || 'Could not delete meeting(s).', 'error');
      return false;
    }
    if (deleteAll || (selectedMeetingId && meetingIds.includes(selectedMeetingId))) {
      setSelectedMeetingId(null);
    }
    await fetchWorkspace();
    showToast(
      deleteAll
        ? 'All meetings deleted.'
        : `${meetingIds.length} meeting${meetingIds.length === 1 ? '' : 's'} deleted.`,
      'info'
    );
    return true;
  };

  const startMeetingSession = async (meetingId: string) => {
    setSelectedMeetingId(meetingId);
    await apiFetch(`/api/meetings/${meetingId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'IN_PROGRESS' }),
    });
    await fetchWorkspace();
    setActiveNav('live_meeting');
  };

  const completeMeetingSession = async (
    meetingId: string,
    durationMinutes: number,
    notes: string,
    transcriptText: string,
    hasRecording: boolean
  ) => {
    const res = await apiFetch(`/api/meetings/${meetingId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ durationMinutes, notes, transcriptText, hasRecording }),
    });
    if (res.ok) {
      await fetchWorkspace();
      setSelectedMeetingId(meetingId);
      setActiveNav('meetings');
      showToast('Meeting ended and transcript saved.');
    } else {
      showToast(res.data?.error || 'Could not save meeting transcript.', 'error');
    }
  };

  const saveTranscript = async (meetingId: string, content: string) => {
    const res = await apiFetch(`/api/transcripts/${meetingId}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    });
    if (res.ok) {
      await fetchWorkspace();
      showToast('Transcript changes saved.');
    } else {
      showToast(res.data?.error || 'Could not save transcript.', 'error');
    }
  };

  const deleteTranscripts = async (
    transcriptIds: string[],
    deleteAll = false
  ): Promise<boolean> => {
    const affectedMeetingIds = new Set(
      state.transcripts
        .filter((t) => transcriptIds.includes(t.id))
        .map((t) => t.meetingId)
    );
    const res = await apiFetch('/api/transcripts/delete', {
      method: 'POST',
      body: JSON.stringify({ ids: transcriptIds, deleteAll }),
    });
    if (!res.ok) {
      showToast(res.data?.error || 'Could not delete transcript(s).', 'error');
      return false;
    }
    if (deleteAll || (selectedMeetingId && affectedMeetingIds.has(selectedMeetingId))) {
      setSelectedMeetingId(null);
    }
    await fetchWorkspace();
    showToast(
      deleteAll
        ? 'All transcripts deleted.'
        : `${transcriptIds.length} transcript${transcriptIds.length === 1 ? '' : 's'} deleted.`,
      'info'
    );
    return true;
  };

  const runAIAnalysis = (meetingId: string): AIAnalysisReport | null => {
    if (!currentUser || currentUser.role !== 'MANAGER') return null;
    const mtg = state.meetings.find((m) => m.id === meetingId);
    const tr = state.transcripts.find((t) => t.meetingId === meetingId);
    if (!mtg || !tr) return null;

    const companyUsers = state.users.filter((u) => u.companyId === currentUser.companyId);
    const report = simulateAIAnalysis(mtg, tr, companyUsers);

    setState((prev) => ({
      ...prev,
      aiAnalyses: [report, ...prev.aiAnalyses.filter((a) => a.meetingId !== meetingId)],
    }));

    void apiFetch('/api/ai-analyses', {
      method: 'POST',
      body: JSON.stringify(report),
    }).then((res) => {
      if (res.ok) void fetchWorkspace();
    });

    showToast('AI analysis completed. Review suggested tasks before approving.');
    return report;
  };

  const updateAIExtractedTask = async (
    analysisId: string,
    taskId: string,
    patch: Partial<AIExtractedTask>
  ) => {
    setState((prev) => ({
      ...prev,
      aiAnalyses: prev.aiAnalyses.map((rep) =>
        rep.id === analysisId
          ? {
              ...rep,
              suggestedTasks: rep.suggestedTasks.map((t) =>
                t.id === taskId ? { ...t, ...patch } : t
              ),
            }
          : rep
      ),
    }));
    await apiFetch(`/api/ai-tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await fetchWorkspace();
  };

  const removeAIExtractedTask = async (analysisId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      aiAnalyses: prev.aiAnalyses.map((rep) =>
        rep.id === analysisId
          ? {
              ...rep,
              suggestedTasks: rep.suggestedTasks.filter((t) => t.id !== taskId),
            }
          : rep
      ),
    }));
    await apiFetch(`/api/ai-tasks/${taskId}`, { method: 'DELETE' });
    await fetchWorkspace();
    showToast('Suggested task removed.', 'info');
  };

  const approveAIExtractedTask = async (analysisId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      aiAnalyses: prev.aiAnalyses.map((rep) =>
        rep.id === analysisId
          ? {
              ...rep,
              suggestedTasks: rep.suggestedTasks.map((t) =>
                t.id === taskId ? { ...t, approved: true } : t
              ),
            }
          : rep
      ),
    }));
    await apiFetch(`/api/ai-tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ approved: true }),
    });
    await fetchWorkspace();
    showToast('Task approved. You can now assign it to the employee.');
  };

  const assignAIExtractedTask = async (_analysisId: string, taskId: string) => {
    const res = await apiFetch(`/api/ai-tasks/${taskId}/assign`, {
      method: 'POST',
    });
    if (res.ok) {
      await fetchWorkspace();
      showToast('Task assigned.');
    } else {
      showToast(res.data?.error || 'Could not assign task.', 'error');
    }
  };

  const createTask = async (data: {
    title: string;
    description: string;
    assignedToId: string;
    priority: TaskPriority;
    deadline: string;
    relatedMeetingId?: string;
  }) => {
    const res = await apiFetch('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.ok) {
      await fetchWorkspace();
      showToast(`Task "${data.title}" created and assigned.`);
    } else {
      showToast(res.data?.error || 'Could not create task.', 'error');
    }
  };

  const updateTask = async (taskId: string, patch: Partial<TaskItem>) => {
    const res = await apiFetch(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await fetchWorkspace();
      showToast('Task updated.');
    } else {
      showToast(res.data?.error || 'Could not update task.', 'error');
    }
  };

  const deleteTask = async (taskId: string) => {
    const res = await apiFetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchWorkspace();
      showToast('Task deleted.', 'info');
    }
  };

  const updateEmployeeTaskStatus = async (taskId: string, status: TaskStatus) => {
    const res = await apiFetch(`/api/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchWorkspace();
      showToast(`Task status updated to ${status.replace('_', ' ')}.`);
    } else {
      showToast(res.data?.error || 'Could not update task status.', 'error');
    }
  };

  const sendAssistantMessage = async (text: string) => {
    if (!currentUser || !text.trim()) return;
    const companyUsers = state.users.filter(
      (u) => u.companyId === currentUser.companyId && u.role === 'EMPLOYEE'
    );
    const companyTasks = state.tasks.filter((t) => t.companyId === currentUser.companyId);
    const companyMeetings = state.meetings.filter((m) => m.companyId === currentUser.companyId);
    const companyAnalyses = state.aiAnalyses.filter(
      (a) => a.companyId === currentUser.companyId
    );
    const userNotifs = state.notifications.filter(
      (n) => n.recipientId === currentUser.id
    );

    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      sender: 'USER',
      text: text.trim(),
      timestamp: getNowTimestamp(),
    };

    const replyText = generateSimulatedAssistantReply(text, {
      currentUser,
      employees: companyUsers,
      tasks: companyTasks,
      meetings: companyMeetings,
      aiAnalyses: companyAnalyses,
      notifications: userNotifs,
    });

    const assistantMsg: ChatMessage = {
      id: `msg-a-${Date.now() + 1}`,
      sender: 'ASSISTANT',
      text: replyText,
      timestamp: getNowTimestamp(),
    };

    setState((prev) => {
      const existing = prev.chatHistories[currentUser.id] || [];
      return {
        ...prev,
        chatHistories: {
          ...prev.chatHistories,
          [currentUser.id]: [...existing, userMsg, assistantMsg],
        },
      };
    });

    await apiFetch('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ userMessage: userMsg, assistantMessage: assistantMsg }),
    });
  };

  const clearAssistantHistory = async () => {
    if (!currentUser) return;
    await apiFetch('/api/chat', { method: 'DELETE' });
    setState((prev) => ({
      ...prev,
      chatHistories: {
        ...prev.chatHistories,
        [currentUser.id]: [],
      },
    }));
    showToast('Conversation cleared.', 'info');
  };

  const markNotificationRead = async (notifId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notifId ? { ...n, read: true } : n
      ),
    }));
    await apiFetch(`/api/notifications/${notifId}/read`, { method: 'PATCH' });
  };

  const markAllNotificationsRead = async () => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.recipientId === currentUser.id ? { ...n, read: true } : n
      ),
    }));
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    showToast('All notifications marked as read.');
  };

  const updateProfile = async (patch: {
    fullName?: string;
    designation?: string;
    companyEmail?: string;
    personalEmail?: string;
    avatarUrl?: string;
  }) => {
    const res = await apiFetch('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await fetchWorkspace();
      showToast('Profile information updated.');
    } else {
      showToast(res.data?.error || 'Could not update profile.', 'error');
    }
  };

  const updateNotificationPrefs = async (prefs: NotificationPrefs) => {
    const res = await apiFetch('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({ notificationPrefs: prefs }),
    });
    if (res.ok) {
      await fetchWorkspace();
      showToast('Notification preferences saved.');
    }
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<ActionResult> => {
    const res = await apiFetch('/api/profile/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (!res.ok) {
      return { ok: false, error: res.data?.error || 'Could not update password.' };
    }
    showToast('Password updated successfully.');
    return { ok: true };
  };

  const updateCompanyInfo = async (patch: {
    name?: string;
    registrationId?: string;
    industry?: string;
  }) => {
    const res = await apiFetch('/api/company', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await fetchWorkspace();
      showToast('Company information updated.');
    }
  };

  return (
    <MeetFlowContext.Provider
      value={{
        state,
        currentUser,
        authBooting,
        activeNav,
        setActiveNav,
        selectedMeetingId,
        setSelectedMeetingId,
        openScheduleModalOnMeetings,
        setOpenScheduleModalOnMeetings,
        openScheduleMeetingModal,
        toast,
        showToast,
        login,
        logout,
        registerManager,
        registerEmployee,
        approveEmployee,
        rejectEmployee,
        createMeeting,
        startInstantMeeting,
        updateMeeting,
        cancelMeeting,
        deleteMeetings,
        startMeetingSession,
        completeMeetingSession,
        saveTranscript,
        deleteTranscripts,
        runAIAnalysis,
        updateAIExtractedTask,
        removeAIExtractedTask,
        approveAIExtractedTask,
        assignAIExtractedTask,
        createTask,
        updateTask,
        deleteTask,
        updateEmployeeTaskStatus,
        sendAssistantMessage,
        clearAssistantHistory,
        markNotificationRead,
        markAllNotificationsRead,
        updateProfile,
        updateNotificationPrefs,
        changePassword,
        updateCompanyInfo,
      }}
    >
      {children}
    </MeetFlowContext.Provider>
  );
};

export function useMeetFlow(): MeetFlowContextValue {
  const ctx = useContext(MeetFlowContext);
  if (!ctx) throw new Error('useMeetFlow must be used inside MeetFlowProvider');
  return ctx;
}
