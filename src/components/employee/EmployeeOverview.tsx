import React from 'react';
import {
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  Layers,
  PlayCircle,
} from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import {
  formatReadableDate,
  isApproachingDeadline,
  isTaskOverdue,
} from '../../utils/dateUtils';
import { StatusBadge } from '../common/StatusBadge';

export const EmployeeOverview: React.FC = () => {
  const { state, currentUser, setActiveNav, markNotificationRead } = useMeetFlow();

  if (!currentUser) return null;

  const myTasks = state.tasks.filter((t) => t.assignedToId === currentUser.id);
  const pendingCount = myTasks.filter(
    (t) => t.status === 'PENDING' && !isTaskOverdue(t)
  ).length;
  const inProgressCount = myTasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const completedCount = myTasks.filter((t) => t.status === 'COMPLETED').length;
  const upcomingDeadlines = myTasks.filter(
    (t) => isApproachingDeadline(t, 7) || isTaskOverdue(t)
  );

  const myNotifications = state.notifications
    .filter((n) => n.recipientId === currentUser.id)
    .slice(0, 4);

  const myActivities = state.activities
    .filter((a) => a.companyId === currentUser.companyId && a.actorId === currentUser.id)
    .slice(0, 5);

  const kpiCards = [
    {
      label: 'Total Assigned Tasks',
      value: myTasks.length,
      icon: <Layers className="w-5 h-5 text-[#4B19B8]" />,
      bg: 'bg-[#F2ECFF]',
    },
    {
      label: 'Pending Tasks',
      value: pendingCount,
      icon: <Clock className="w-5 h-5 text-[#6334D5]" />,
      bg: 'bg-[#F2ECFF]',
    },
    {
      label: 'In Progress',
      value: inProgressCount,
      icon: <PlayCircle className="w-5 h-5 text-[#4B19B8]" />,
      bg: 'bg-[#F2ECFF]',
    },
    {
      label: 'Completed Tasks',
      value: completedCount,
      icon: <CheckCircle2 className="w-5 h-5 text-[#20C55E]" />,
      bg: 'bg-[#E9F9EF]',
    },
    {
      label: 'Upcoming Deadlines',
      value: upcomingDeadlines.length,
      icon: <CalendarClock className="w-5 h-5 text-[#20C55E]" />,
      bg: 'bg-[#E9F9EF]',
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 5 Employee KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {kpiCards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => setActiveNav('tasks')}
            className="text-left bg-white rounded-[16px] sm:rounded-[18px] p-3.5 sm:p-4 shadow-[0_8px_24px_rgba(17,8,45,0.12)] border border-[#EAE8F3] hover:border-[#C5B3F7] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <div className={`w-9 h-9 rounded-full ${c.bg} flex items-center justify-center shrink-0`}>
                {c.icon}
              </div>
              <span className="font-display text-xl sm:text-2xl font-bold text-[#21113F] tabular-nums">
                {c.value}
              </span>
            </div>
            <div className="mt-2.5 text-xs sm:text-[13px] font-semibold text-[#21113F] leading-snug">
              {c.label}
            </div>
          </button>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* My Recent Tasks */}
        <div className="lg:col-span-7 bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_10px_28px_rgba(17,8,45,0.14)] border border-[#EAE8F3]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base font-bold text-[#21113F]">
              My Recent Tasks
            </h2>
            <button
              type="button"
              onClick={() => setActiveNav('tasks')}
              className="text-xs font-semibold text-[#4B19B8] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Open My Tasks</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {myTasks.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6E6A85]">
              You have no tasks assigned yet.
            </p>
          ) : (
            <div className="space-y-3">
              {myTasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  onClick={() => setActiveNav('tasks')}
                  className="p-4 rounded-xl border border-[#EAE8F3] bg-[#FAFAFD] hover:border-[#C5B3F7] flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-all"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#21113F] truncate">
                      {task.title}
                    </div>
                    <div className="text-xs text-[#6E6A85] mt-0.5">
                      Due {formatReadableDate(task.deadline)} · {task.relatedMeetingTitle || 'Direct Assignment'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={task.priority} compact />
                    <StatusBadge
                      status={isTaskOverdue(task) ? 'OVERDUE' : task.status}
                      compact
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Deadlines + Important Notifications */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-[22px] p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
            <h2 className="font-display text-base font-bold text-[#21113F] mb-3">
              Upcoming Deadlines
            </h2>
            {upcomingDeadlines.length === 0 ? (
              <p className="py-4 text-sm text-[#6E6A85]">
                No deadlines within the next 7 days.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingDeadlines.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setActiveNav('tasks')}
                    className="p-3 rounded-xl bg-[#FAFAFD] border border-[#EAE8F3] flex items-center justify-between gap-3 cursor-pointer hover:border-[#4B19B8]"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#21113F] truncate">
                        {t.title}
                      </div>
                      <div className="text-xs font-mono-num text-[#6E6A85] mt-0.5">
                        {formatReadableDate(t.deadline)}
                      </div>
                    </div>
                    <StatusBadge
                      status={isTaskOverdue(t) ? 'OVERDUE' : t.status}
                      compact
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-[22px] p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-display text-base font-bold text-[#21113F]">
                Important Notifications
              </h2>
              <button
                type="button"
                onClick={() => setActiveNav('notifications')}
                className="text-xs font-semibold text-[#4B19B8] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>

            {myNotifications.length === 0 ? (
              <p className="py-4 text-sm text-[#6E6A85]">No notifications yet.</p>
            ) : (
              <div className="space-y-2.5">
                {myNotifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => {
                      markNotificationRead(n.id);
                      if (n.targetSection) setActiveNav(n.targetSection);
                    }}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                      n.read
                        ? 'bg-white border-[#EAE8F3] text-[#6E6A85]'
                        : 'bg-[#F5F2FF] border-[#DFD2FA] text-[#21113F]'
                    }`}
                  >
                    <div className="font-semibold flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-[#4B19B8]" />
                      <span>{n.title}</span>
                    </div>
                    <p className="mt-1 leading-relaxed">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-[22px] p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
        <h2 className="font-display text-base font-bold text-[#21113F] mb-3">
          Recent Activity
        </h2>
        {myActivities.length === 0 ? (
          <p className="text-sm text-[#6E6A85]">
            Your task status updates and completions will appear here.
          </p>
        ) : (
          <div className="space-y-2.5">
            {myActivities.map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between gap-4 text-sm py-2 border-b border-[#F3F1FA] last:border-b-0"
              >
                <span className="text-[#4D4766]">
                  You {act.action}{' '}
                  <span className="font-semibold text-[#4B19B8]">{act.target}</span>
                </span>
                <span className="text-xs font-mono-num text-[#6E6A85] shrink-0">
                  {act.timestamp}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
