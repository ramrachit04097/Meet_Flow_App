import {
  AIAnalysisReport,
  AppNotification,
  Meeting,
  TaskItem,
  User,
} from '../types';
import { formatReadableDate, isApproachingDeadline, isTaskOverdue } from './dateUtils';

interface AssistantContext {
  currentUser: User;
  employees: User[];
  tasks: TaskItem[];
  meetings: Meeting[];
  aiAnalyses: AIAnalysisReport[];
  notifications: AppNotification[];
}

export function generateSimulatedAssistantReply(
  query: string,
  ctx: AssistantContext
): string {
  const q = query.toLowerCase().trim();
  const { currentUser, employees, tasks, meetings, aiAnalyses, notifications } = ctx;

  if (currentUser.role === 'MANAGER') {
    const approvedEmps = employees.filter((e) => e.status === 'APPROVED');
    const pendingEmps = employees.filter((e) => e.status === 'PENDING');
    const overdueTasks = tasks.filter(isTaskOverdue);
    const pendingTasks = tasks.filter((t) => t.status === 'PENDING');
    const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS');
    const completedTasks = tasks.filter((t) => t.status === 'COMPLETED');
    const upcomingMeetings = meetings.filter((m) => m.status === 'UPCOMING');
    const approaching = tasks.filter((t) => isApproachingDeadline(t, 5));

    if (q.includes('overdue')) {
      if (overdueTasks.length === 0) {
        return 'Great news — there are currently 0 overdue tasks across your company.';
      }
      const lines = overdueTasks.map((t) => {
        const assignee = employees.find((e) => e.id === t.assignedToId)?.fullName || 'Unassigned';
        return `• ${t.title} — Assigned to ${assignee} (Deadline: ${formatReadableDate(t.deadline)}, Priority: ${t.priority})`;
      });
      return `There are currently ${overdueTasks.length} overdue task(s) requiring attention:\n\n${lines.join('\n')}`;
    }

    if (q.includes('pending') && (q.includes('employee') || q.includes('approval'))) {
      if (pendingEmps.length === 0) {
        return 'All employee registration requests have been reviewed. There are 0 pending approvals.';
      }
      const list = pendingEmps
        .map((e) => `• ${e.fullName} (${e.designation}, ID: ${e.employeeId || 'N/A'}) — Registered ${formatReadableDate(e.registrationDate)}`)
        .join('\n');
      return `You have ${pendingEmps.length} pending employee approval(s):\n\n${list}\n\nOpen the Employees section to approve or reject these accounts.`;
    }

    if (q.includes('employee') || q.includes('team') || q.includes('productivity')) {
      const breakdown = approvedEmps.map((e) => {
        const empTasks = tasks.filter((t) => t.assignedToId === e.id);
        const done = empTasks.filter((t) => t.status === 'COMPLETED').length;
        const active = empTasks.filter((t) => t.status !== 'COMPLETED').length;
        return `• ${e.fullName} (${e.designation}): ${done} completed, ${active} active task(s)`;
      });
      return `Team Overview for ${currentUser.companyName} (${approvedEmps.length} approved, ${pendingEmps.length} pending approval):\n\n${breakdown.join('\n')}`;
    }

    if (q.includes('meeting') || q.includes('summary') || q.includes('summaries')) {
      const recentAnalyses = aiAnalyses.slice(0, 3);
      const upcomingText = upcomingMeetings.length
        ? upcomingMeetings
            .map((m) => `• ${m.title} on ${formatReadableDate(m.date)} (${m.startTime}–${m.endTime})`)
            .join('\n')
        : 'No upcoming meetings scheduled.';

      const summaryText = recentAnalyses.length
        ? recentAnalyses
            .map((a) => {
              const m = meetings.find((mt) => mt.id === a.meetingId);
              return `• ${m?.title || 'Meeting'}: ${a.summary}`;
            })
            .join('\n')
        : 'No AI meeting summaries generated yet.';

      return `Upcoming Meetings:\n${upcomingText}\n\nRecent AI Meeting Summaries:\n${summaryText}`;
    }

    if (q.includes('deadline') || q.includes('upcoming')) {
      if (approaching.length === 0) {
        return 'No active tasks have deadlines within the next 5 days.';
      }
      const list = approaching
        .map((t) => {
          const emp = employees.find((e) => e.id === t.assignedToId)?.fullName || 'Team Member';
          return `• ${t.title} (${emp}) — Due ${formatReadableDate(t.deadline)} [${t.status.replace('_', ' ')}]`;
        })
        .join('\n');
      return `Tasks with deadlines in the next 5 days:\n\n${list}`;
    }

    if (q.includes('pending') || q.includes('task') || q.includes('work')) {
      return `Company Task Summary for ${currentUser.companyName}:\n• Total Tasks: ${tasks.length}\n• Pending: ${pendingTasks.length}\n• In Progress: ${inProgressTasks.length}\n• Completed: ${completedTasks.length}\n• Overdue: ${overdueTasks.length}\n\nAsk me about "overdue tasks", "team productivity", "upcoming deadlines", or "meeting summaries" for deeper details.`;
    }

    return `Hello ${currentUser.fullName.split(' ')[0]}. I can help you review ${currentUser.companyName}'s operations:\n• ${approvedEmps.length} approved employees (${pendingEmps.length} awaiting approval)\n• ${tasks.length} total tasks (${overdueTasks.length} overdue, ${completedTasks.length} completed)\n• ${upcomingMeetings.length} upcoming meeting(s)\n\nTry asking: "Which tasks are overdue?", "Summarize recent meetings", or "Show team productivity."`;
  }

  // EMPLOYEE ROLE — strictly scoped to their own tasks, deadlines, and notifications
  const myTasks = tasks.filter((t) => t.assignedToId === currentUser.id);
  const myPending = myTasks.filter((t) => t.status === 'PENDING');
  const myInProgress = myTasks.filter((t) => t.status === 'IN_PROGRESS');
  const myCompleted = myTasks.filter((t) => t.status === 'COMPLETED');
  const myOverdue = myTasks.filter(isTaskOverdue);
  const myApproaching = myTasks.filter((t) => isApproachingDeadline(t, 5));
  const myUnreadNotifs = notifications.filter((n) => n.recipientId === currentUser.id && !n.read);

  if (
    q.includes('other employee') ||
    q.includes('everyone') ||
    q.includes('all employees') ||
    q.includes('company productivity')
  ) {
    return 'For workspace privacy, your assistant can only view your own assigned tasks, deadlines, meetings, and notifications. Please contact your manager for team-wide metrics.';
  }

  if (q.includes('notification') || q.includes('alert') || q.includes('unread')) {
    if (myUnreadNotifs.length === 0) {
      return 'You are all caught up — you have 0 unread notifications.';
    }
    const list = myUnreadNotifs.map((n) => `• ${n.title}: ${n.message}`).join('\n');
    return `You have ${myUnreadNotifs.length} unread notification(s):\n\n${list}`;
  }

  if (q.includes('deadline') || q.includes('due') || q.includes('overdue')) {
    const relevant = [...myOverdue, ...myApproaching.filter((t) => !myOverdue.includes(t))];
    if (relevant.length === 0) {
      return 'You have no overdue or approaching deadlines in the next 5 days.';
    }
    const list = relevant
      .map(
        (t) =>
          `• ${t.title} — Due ${formatReadableDate(t.deadline)} (${isTaskOverdue(t) ? 'OVERDUE' : t.status.replace('_', ' ')})`
      )
      .join('\n');
    return `Here are your priority deadlines:\n\n${list}`;
  }

  if (q.includes('status') || q.includes('task') || q.includes('work') || q.includes('pending')) {
    if (myTasks.length === 0) {
      return 'You do not have any tasks assigned yet.';
    }
    const list = myTasks
      .map(
        (t) =>
          `• ${t.title} — ${t.status.replace('_', ' ')} (Priority: ${t.priority}, Due: ${formatReadableDate(t.deadline)})`
      )
      .join('\n');
    return `Your Assigned Tasks (${myTasks.length} total: ${myPending.length} Pending, ${myInProgress.length} In Progress, ${myCompleted.length} Completed):\n\n${list}`;
  }

  return `Hi ${currentUser.fullName.split(' ')[0]}! Here is your personal summary:\n• Assigned Tasks: ${myTasks.length} (${myInProgress.length} in progress, ${myPending.length} pending, ${myOverdue.length} overdue)\n• Unread Notifications: ${myUnreadNotifs.length}\n\nTry asking: "What are my upcoming deadlines?", "Show my task statuses", or "Do I have unread notifications?"`;
}
