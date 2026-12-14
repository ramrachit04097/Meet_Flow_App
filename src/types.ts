export type UserRole = 'MANAGER' | 'EMPLOYEE';

export type AccountStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export type TaskPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export type MeetingStatus = 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export type NavSection =
  | 'overview'
  | 'employees'
  | 'meetings'
  | 'live_meeting'
  | 'transcripts'
  | 'tasks'
  | 'assistant'
  | 'notifications'
  | 'settings'
  | 'profile';

export interface Company {
  id: string;
  name: string;
  registrationId?: string;
  industry?: string;
  createdAt: string;
}

export interface NotificationPrefs {
  taskAssignments: boolean;
  deadlineReminders: boolean;
  meetingAlerts: boolean;
  approvalUpdates: boolean;
  weeklyDigest: boolean;
}

export interface User {
  id: string;
  userId: string; // login handle
  password: string;
  role: UserRole;
  fullName: string;
  designation: string;
  companyId: string;
  companyName: string;
  companyEmail: string;
  personalEmail: string;
  employeeId?: string;
  status: AccountStatus;
  registrationDate: string;
  avatarUrl?: string;
  notificationPrefs: NotificationPrefs;
}

export interface Meeting {
  id: string;
  companyId: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  participantIds: string[]; // User.id
  agenda: string;
  status: MeetingStatus;
  durationMinutes?: number;
  notes?: string;
  createdBy: string; // Manager User.id
  createdAt: string;
  rsvpSent?: boolean;
}

export interface Transcript {
  id: string;
  meetingId: string;
  companyId: string;
  content: string;
  durationLabel: string;
  updatedAt: string;
  hasRecording?: boolean;
}

export interface AIExtractedTask {
  id: string;
  meetingId: string;
  title: string;
  description: string;
  suggestedEmployeeId: string;
  priority: TaskPriority;
  suggestedDeadline: string; // YYYY-MM-DD
  meetingReference: string;
  approved: boolean;
  assigned: boolean;
  assignedTaskId?: string;
}

export interface AIAnalysisReport {
  id: string;
  meetingId: string;
  companyId: string;
  generatedAt: string;
  summary: string;
  discussionPoints: string[];
  decisionsMade: string[];
  suggestedTasks: AIExtractedTask[];
}

export interface TaskItem {
  id: string;
  companyId: string;
  title: string;
  description: string;
  assignedToId: string; // Employee User.id
  assignedById: string; // Manager User.id
  priority: TaskPriority;
  assignedDate: string; // YYYY-MM-DD
  deadline: string; // YYYY-MM-DD
  status: TaskStatus;
  relatedMeetingId?: string;
  relatedMeetingTitle?: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  companyId: string;
  recipientId: string;
  title: string;
  message: string;
  category: 'APPROVAL' | 'TASK' | 'DEADLINE' | 'MEETING' | 'COMPLETION';
  createdAt: string;
  read: boolean;
  targetSection?: NavSection;
}

export interface ActivityEvent {
  id: string;
  companyId: string;
  actorName: string;
  actorId: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  sender: 'USER' | 'ASSISTANT';
  text: string;
  timestamp: string;
}

export interface MeetFlowState {
  companies: Company[];
  users: User[];
  meetings: Meeting[];
  transcripts: Transcript[];
  aiAnalyses: AIAnalysisReport[];
  tasks: TaskItem[];
  notifications: AppNotification[];
  activities: ActivityEvent[];
  chatHistories: Record<string, ChatMessage[]>;
  currentUserId: string | null;
}
