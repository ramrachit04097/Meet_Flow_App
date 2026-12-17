import React from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Layers,
  Play,
  Plus,
  Users,
} from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { formatReadableDate, isTaskOverdue } from '../../utils/dateUtils';
import { EmployeeWorkloadChart } from './DashboardCharts';

export const ManagerOverview: React.FC = () => {
  const {
    state,
    currentUser,
    setActiveNav,
    openScheduleMeetingModal,
    startMeetingSession,
    updateMeeting,
    showToast,
  } = useMeetFlow();

  if (!currentUser) return null;

  const companyEmployees = state.users.filter(
    (u) => u.companyId === currentUser.companyId && u.role === 'EMPLOYEE'
  );
  const approvedEmployees = companyEmployees.filter((u) => u.status === 'APPROVED');
  const pendingEmployees = companyEmployees.filter((u) => u.status === 'PENDING');

  const companyMeetings = state.meetings.filter(
    (m) => m.companyId === currentUser.companyId && m.status !== 'CANCELLED'
  );
  const upcomingMeetings = companyMeetings.filter((m) => m.status === 'UPCOMING');

  const companyTasks = state.tasks.filter((t) => t.companyId === currentUser.companyId);
  const activeTasks = companyTasks.filter((t) => t.status === 'IN_PROGRESS');
  const completedTasks = companyTasks.filter((t) => t.status === 'COMPLETED');
  const pendingTasks = companyTasks.filter(
    (t) => t.status === 'PENDING' && !isTaskOverdue(t)
  );
  const overdueTasks = companyTasks.filter(isTaskOverdue);

  const nextMeeting = upcomingMeetings[0];

  const kpiCards = [
    {
      label: 'Total Employees',
      value: approvedEmployees.length,
      sub: `${pendingEmployees.length} pending`,
      icon: <Users className="w-5 h-5 text-[#4B19B8]" />,
      iconBg: 'bg-[#F2ECFF]',
      target: 'employees' as const,
    },
    {
      label: 'Total Meetings',
      value: companyMeetings.length,
      sub: `${upcomingMeetings.length} upcoming`,
      icon: <CalendarClock className="w-5 h-5 text-[#20C55E]" />,
      iconBg: 'bg-[#E9F9EF]',
      target: 'meetings' as const,
    },
    {
      label: 'Active Tasks',
      value: activeTasks.length,
      sub: 'In progress now',
      icon: <Layers className="w-5 h-5 text-[#4B19B8]" />,
      iconBg: 'bg-[#F2ECFF]',
      target: 'tasks' as const,
    },
    {
      label: 'Completed Tasks',
      value: completedTasks.length,
      sub: 'Delivered on track',
      icon: <CheckCircle2 className="w-5 h-5 text-[#20C55E]" />,
      iconBg: 'bg-[#E9F9EF]',
      target: 'tasks' as const,
    },
    {
      label: 'Pending Tasks',
      value: pendingTasks.length,
      sub: 'Awaiting start',
      icon: <Clock className="w-5 h-5 text-[#6334D5]" />,
      iconBg: 'bg-[#F2ECFF]',
      target: 'tasks' as const,
    },
    {
      label: 'Overdue Tasks',
      value: overdueTasks.length,
      sub: overdueTasks.length > 0 ? 'Needs follow-up' : 'All on schedule',
      icon: (
        <AlertTriangle
          className={`w-5 h-5 ${overdueTasks.length > 0 ? 'text-[#DC2626]' : 'text-[#20C55E]'}`}
        />
      ),
      iconBg: overdueTasks.length > 0 ? 'bg-[#FEF2F2]' : 'bg-[#E9F9EF]',
      target: 'tasks' as const,
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 6 KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6 gap-3 sm:gap-4">
        {kpiCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => setActiveNav(card.target)}
            className="text-left bg-white rounded-[16px] sm:rounded-[18px] p-3.5 sm:p-4 shadow-[0_8px_24px_rgba(17,8,45,0.12)] border border-[#EAE8F3] hover:border-[#C5B3F7] hover:-translate-y-0.5 transition-all cursor-pointer min-h-[104px] flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <div
                className={`w-9 h-9 rounded-full ${card.iconBg} flex items-center justify-center shrink-0`}
              >
                {card.icon}
              </div>
              <span className="font-display text-xl sm:text-2xl font-bold text-[#21113F] tabular-nums">
                {card.value}
              </span>
            </div>
            <div className="mt-2.5">
              <div className="text-xs sm:text-[13px] font-semibold text-[#21113F] leading-snug">
                {card.label}
              </div>
              <div className="text-[11px] sm:text-xs text-[#6E6A85] mt-0.5 leading-snug">
                {card.sub}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Employee Workload Graph + Upcoming Meetings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-6">
          <EmployeeWorkloadChart employees={companyEmployees} tasks={companyTasks} />
        </div>

        <div className="lg:col-span-6 bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_10px_28px_rgba(17,8,45,0.14)] border border-[#EAE8F3] flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="font-display text-base font-bold text-[#21113F]">
              Upcoming Meetings
            </h3>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={openScheduleMeetingModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F2ECFF] hover:bg-[#E5DAFD] text-xs font-semibold text-[#4B19B8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Schedule Meeting</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveNav('meetings')}
                className="text-xs font-semibold text-[#4B19B8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                View all
              </button>
            </div>
          </div>

          {nextMeeting ? (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="flex flex-col sm:flex-row items-center gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-[#FAFAFD] border border-[#EAE8F3]">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#F2ECFF] text-[#4B19B8] flex flex-col items-center justify-center border border-[#DFD2FA] shrink-0">
                  <Calendar className="w-4 h-4 sm:w-5 sm:h-5 mb-0.5" />
                  <span className="font-mono-num text-xs font-bold">
                    {nextMeeting.date.slice(8, 10)}
                  </span>
                </div>
                <div className="flex-1 min-w-0 text-center sm:text-left">
                  <div className="text-sm sm:text-base font-bold text-[#21113F] truncate">
                    {nextMeeting.title}
                  </div>
                  <div className="font-display text-xs sm:text-sm font-semibold text-[#4B19B8] mt-0.5">
                    {formatReadableDate(nextMeeting.date)}
                  </div>
                  <div className="text-xs text-[#6E6A85] mt-0.5 font-mono-num">
                    {nextMeeting.startTime} – {nextMeeting.endTime} · {nextMeeting.participantIds.length} participants
                  </div>
                </div>
              </div>

              {upcomingMeetings.length > 1 && (
                <div className="space-y-2">
                  {upcomingMeetings.slice(1, 3).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setActiveNav('meetings')}
                      className="w-full text-left flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#FAFAFD] border border-[#EAE8F3] hover:border-[#C5B3F7] cursor-pointer transition-colors"
                    >
                      <span className="text-sm font-medium text-[#21113F] truncate">
                        {m.title}
                      </span>
                      <span className="text-xs font-mono-num text-[#6E6A85] whitespace-nowrap shrink-0">
                        {formatReadableDate(m.date)} · {m.startTime}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => startMeetingSession(nextMeeting.id)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-sm font-semibold shadow-[0_6px_16px_rgba(75,25,184,0.28)] transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Start Meeting</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateMeeting(nextMeeting.id, { rsvpSent: true });
                    showToast(`RSVP reminders sent for "${nextMeeting.title}".`);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#EAE8F3] hover:bg-[#F5F2FF] text-xs font-semibold text-[#4B19B8] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {nextMeeting.rsvpSent ? 'Reminders Sent' : 'Send RSVP'}
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center my-auto py-8 px-2">
              <div className="w-12 h-12 rounded-2xl bg-[#F2ECFF] text-[#6334D5] flex items-center justify-center mx-auto mb-3">
                <CalendarClock className="w-6 h-6" />
              </div>
              <div className="font-display text-base font-bold text-[#21113F]">
                No Upcoming Meetings
              </div>
              <p className="text-xs text-[#6E6A85] mt-1 max-w-xs mx-auto leading-relaxed">
                Use Schedule Meeting above to plan a sync, capture transcripts, and extract tasks.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
