import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  CheckSquare,
  UserCheck,
} from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { TaskStatus } from '../../types';
import { formatReadableDate, isTaskOverdue } from '../../utils/dateUtils';
import { StatusBadge } from '../common/StatusBadge';

type EmpTaskFilter = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE';

export const EmployeeTasksPage: React.FC = () => {
  const { state, currentUser, updateEmployeeTaskStatus } = useMeetFlow();
  const [filter, setFilter] = useState<EmpTaskFilter>('ALL');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [confirmationMsg, setConfirmationMsg] = useState<string | null>(null);

  const myTasks = useMemo(
    () => state.tasks.filter((t) => t.assignedToId === currentUser?.id),
    [state.tasks, currentUser?.id]
  );

  const filteredTasks = useMemo(() => {
    return myTasks.filter((t) => {
      const overdue = isTaskOverdue(t);
      if (filter === 'PENDING' && (t.status !== 'PENDING' || overdue)) return false;
      if (filter === 'IN_PROGRESS' && t.status !== 'IN_PROGRESS') return false;
      if (filter === 'COMPLETED' && t.status !== 'COMPLETED') return false;
      if (filter === 'OVERDUE' && !overdue) return false;
      return true;
    });
  }, [myTasks, filter]);

  const activeTask =
    filteredTasks.find((t) => t.id === selectedTaskId) || filteredTasks[0] || null;

  if (!currentUser) return null;

  const manager = activeTask
    ? state.users.find((u) => u.id === activeTask.assignedById)
    : null;

  const handleStatusUpdate = (taskId: string, nextStatus: TaskStatus) => {
    updateEmployeeTaskStatus(taskId, nextStatus);
    setConfirmationMsg(
      `Progress saved: Task status updated to ${nextStatus.replace('_', ' ')}.`
    );
    window.setTimeout(() => setConfirmationMsg(null), 4000);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-[#EAE8F3]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#21113F]">
              My Assigned Tasks
            </h2>
            <p className="text-xs sm:text-sm text-[#6E6A85] mt-0.5">
              Select a task to inspect details and update your progress from Pending to In Progress to Completed.
            </p>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="mt-4 flex flex-wrap gap-1.5 sm:gap-2">
          {(
            [
              { key: 'ALL', label: 'All' },
              { key: 'PENDING', label: 'Pending' },
              { key: 'IN_PROGRESS', label: 'In Progress' },
              { key: 'COMPLETED', label: 'Completed' },
              { key: 'OVERDUE', label: 'Overdue' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filter === tab.key
                  ? 'bg-[#4B19B8] text-white shadow-sm'
                  : 'bg-[#F4F2FA] text-[#6E6A85] hover:text-[#21113F]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Master-Detail Task Workspace */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Task List */}
          <div className="lg:col-span-5 space-y-2.5">
            {filteredTasks.length === 0 ? (
              <div className="py-12 text-center bg-[#FAFAFD] rounded-2xl border border-[#EAE8F3]">
                <CheckSquare className="w-10 h-10 text-[#A899D6] mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#21113F]">No tasks found</p>
              </div>
            ) : (
              filteredTasks.map((t) => {
                const isSelected = activeTask?.id === t.id;
                const overdue = isTaskOverdue(t);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedTaskId(t.id);
                      setConfirmationMsg(null);
                    }}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#F3EEFF] border-[#4B19B8]'
                        : 'bg-[#FAFAFD] border-[#EAE8F3] hover:border-[#C5B3F7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#21113F]">
                        {t.title}
                      </span>
                      <StatusBadge status={overdue ? 'OVERDUE' : t.status} compact />
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-xs text-[#6E6A85]">
                      <span className="font-mono-num">
                        Due {formatReadableDate(t.deadline)}
                      </span>
                      <span>·</span>
                      <span>{t.priority} Priority</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Task Execution Detail Panel */}
          <div className="lg:col-span-7">
            {!activeTask ? (
              <div className="h-full min-h-[260px] flex items-center justify-center rounded-2xl border border-[#EAE8F3] bg-[#FAFAFD] text-sm text-[#6E6A85]">
                Select a task from the list to view details and update progress.
              </div>
            ) : (
              <div className="p-4 sm:p-5 lg:p-6 rounded-2xl border border-[#EAE8F3] bg-[#FAFAFD] space-y-4 sm:space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#21113F]">
                      {activeTask.title}
                    </h3>
                    <p className="text-xs text-[#4B19B8] font-medium mt-1">
                      Related Meeting: {activeTask.relatedMeetingTitle || 'Direct Manager Assignment'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={activeTask.priority} />
                    <StatusBadge
                      status={
                        isTaskOverdue(activeTask) ? 'OVERDUE' : activeTask.status
                      }
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white border border-[#EAE8F3] text-sm text-[#4D4766] leading-relaxed">
                  {activeTask.description || 'No additional instructions provided.'}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-white border border-[#EAE8F3] text-sm">
                  <div>
                    <div className="text-xs text-[#6E6A85] flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#4B19B8]" />
                      <span>Assigned Date</span>
                    </div>
                    <div className="font-mono-num font-semibold text-[#21113F] mt-1">
                      {formatReadableDate(activeTask.assignedDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#6E6A85] flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#20C55E]" />
                      <span>Deadline</span>
                    </div>
                    <div className="font-mono-num font-semibold text-[#21113F] mt-1">
                      {formatReadableDate(activeTask.deadline)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#6E6A85] flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-[#4B19B8]" />
                      <span>Assigned By</span>
                    </div>
                    <div className="font-semibold text-[#21113F] mt-1">
                      {manager ? `${manager.fullName} (${manager.designation})` : 'Manager'}
                    </div>
                  </div>
                </div>

                {/* Progress Stepper & Update Button */}
                <div className="pt-2">
                  <div className="text-xs font-bold text-[#21113F] mb-3">
                    Update Task Progress
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        activeTask.status === 'PENDING'
                          ? 'bg-[#4B19B8] text-white border-[#4B19B8]'
                          : 'bg-white text-[#6E6A85] border-[#EAE8F3]'
                      }`}
                    >
                      Pending
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#A899D6]" />
                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        activeTask.status === 'IN_PROGRESS'
                          ? 'bg-[#4B19B8] text-white border-[#4B19B8]'
                          : 'bg-white text-[#6E6A85] border-[#EAE8F3]'
                      }`}
                    >
                      In Progress
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#A899D6]" />
                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        activeTask.status === 'COMPLETED'
                          ? 'bg-[#20C55E] text-white border-[#20C55E]'
                          : 'bg-white text-[#6E6A85] border-[#EAE8F3]'
                      }`}
                    >
                      Completed
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {activeTask.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() =>
                          handleStatusUpdate(activeTask.id, 'IN_PROGRESS')
                        }
                        className="w-full sm:w-auto px-4 sm:px-5 py-2.5 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer"
                      >
                        Start Work (In Progress)
                      </button>
                    )}

                    {activeTask.status === 'IN_PROGRESS' && (
                      <button
                        type="button"
                        onClick={() =>
                          handleStatusUpdate(activeTask.id, 'COMPLETED')
                        }
                        className="w-full sm:w-auto px-4 sm:px-5 py-2.5 rounded-xl bg-[#20C55E] hover:bg-[#19AF51] text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    )}

                    {activeTask.status === 'COMPLETED' && (
                      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E9F9EF] border border-[#C6F0D6] text-xs font-semibold text-[#15803D]">
                        <CheckCircle2 className="w-4 h-4 text-[#20C55E]" />
                        <span>This task is completed.</span>
                      </div>
                    )}
                  </div>

                  {confirmationMsg && (
                    <div
                      role="status"
                      className="mt-3 p-3 rounded-xl bg-[#E9F9EF] border border-[#C6F0D6] text-[#15803D] text-xs font-semibold flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#20C55E]" />
                      <span>{confirmationMsg}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
