import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Edit3,
  Eye,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { TaskItem, TaskPriority, TaskStatus } from '../../types';
import { addDaysISO, formatReadableDate, isTaskOverdue } from '../../utils/dateUtils';
import { Avatar } from '../common/Avatar';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';

type TaskFilter = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE';

export const ManagerTasksPage: React.FC = () => {
  const { state, currentUser, createTask, updateTask, deleteTask } = useMeetFlow();
  const [filter, setFilter] = useState<TaskFilter>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [detailTask, setDetailTask] = useState<TaskItem | null>(null);

  const approvedEmployees = state.users.filter(
    (u) =>
      u.companyId === currentUser?.companyId &&
      u.role === 'EMPLOYEE' &&
      u.status === 'APPROVED'
  );
  const companyMeetings = state.meetings.filter(
    (m) => m.companyId === currentUser?.companyId
  );

  const [form, setForm] = useState({
    title: '',
    description: '',
    assignedToId: approvedEmployees[0]?.id || '',
    priority: 'MEDIUM' as TaskPriority,
    deadline: addDaysISO(5),
    relatedMeetingId: '',
    status: 'PENDING' as TaskStatus,
  });

  const companyTasks = state.tasks.filter(
    (t) => t.companyId === currentUser?.companyId
  );

  const counts = useMemo(
    () => ({
      ALL: companyTasks.length,
      PENDING: companyTasks.filter((t) => t.status === 'PENDING' && !isTaskOverdue(t)).length,
      IN_PROGRESS: companyTasks.filter((t) => t.status === 'IN_PROGRESS').length,
      COMPLETED: companyTasks.filter((t) => t.status === 'COMPLETED').length,
      OVERDUE: companyTasks.filter(isTaskOverdue).length,
    }),
    [companyTasks]
  );

  const filteredTasks = useMemo(() => {
    return companyTasks.filter((t) => {
      const overdue = isTaskOverdue(t);
      if (filter === 'PENDING' && (t.status !== 'PENDING' || overdue)) return false;
      if (filter === 'IN_PROGRESS' && t.status !== 'IN_PROGRESS') return false;
      if (filter === 'COMPLETED' && t.status !== 'COMPLETED') return false;
      if (filter === 'OVERDUE' && !overdue) return false;
      return true;
    });
  }, [companyTasks, filter]);

  if (!currentUser) return null;

  const openCreateModal = () => {
    setEditingTask(null);
    setForm({
      title: '',
      description: '',
      assignedToId: approvedEmployees[0]?.id || '',
      priority: 'MEDIUM',
      deadline: addDaysISO(5),
      relatedMeetingId: '',
      status: 'PENDING',
    });
    setModalOpen(true);
  };

  const openEditModal = (t: TaskItem) => {
    setEditingTask(t);
    setForm({
      title: t.title,
      description: t.description,
      assignedToId: t.assignedToId,
      priority: t.priority,
      deadline: t.deadline,
      relatedMeetingId: t.relatedMeetingId || '',
      status: t.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.assignedToId || !form.deadline) return;

    if (editingTask) {
      const relMeeting = companyMeetings.find((m) => m.id === form.relatedMeetingId);
      updateTask(editingTask.id, {
        title: form.title.trim(),
        description: form.description.trim(),
        assignedToId: form.assignedToId,
        priority: form.priority,
        deadline: form.deadline,
        status: form.status,
        relatedMeetingId: relMeeting?.id,
        relatedMeetingTitle: relMeeting?.title,
      });
    } else {
      createTask({
        title: form.title,
        description: form.description,
        assignedToId: form.assignedToId,
        priority: form.priority,
        deadline: form.deadline,
        relatedMeetingId: form.relatedMeetingId || undefined,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_10px_28px_rgba(17,8,45,0.14)] border border-[#EAE8F3]">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAE8F3]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#21113F]">
              Team Task Management
            </h2>
            <p className="text-xs sm:text-sm text-[#6E6A85] mt-0.5">
              Create, assign, prioritize, and monitor task execution across your team.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Task</span>
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { key: 'ALL', label: 'All Tasks' },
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
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.key
                  ? 'bg-[#4B19B8] text-white shadow-sm'
                  : 'bg-[#F4F2FA] text-[#6E6A85] hover:text-[#21113F]'
              }`}
            >
              {tab.label} ({counts[tab.key]})
            </button>
          ))}
        </div>

        {/* Responsive Tasks List */}
        <div className="mt-4">
          {filteredTasks.length === 0 ? (
            <div className="py-12 text-center">
              <CheckSquare className="w-10 h-10 text-[#A899D6] mx-auto mb-3" />
              <div className="font-display text-base font-bold text-[#21113F]">
                No tasks in this category
              </div>
              <p className="text-xs sm:text-sm text-[#6E6A85] mt-1 max-w-sm mx-auto">
                Create a task manually or analyze a meeting transcript to approve and assign tasks.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Stacked Cards */}
              <div className="md:hidden space-y-3">
                {filteredTasks.map((task) => {
                  const emp = state.users.find((u) => u.id === task.assignedToId);
                  const overdue = isTaskOverdue(task);
                  return (
                    <div
                      key={task.id}
                      className="p-4 rounded-2xl border border-[#EAE8F3] bg-[#FAFAFD] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#21113F]">
                            {task.title}
                          </div>
                          {task.description && (
                            <p className="text-xs text-[#6E6A85] mt-0.5 line-clamp-2">
                              {task.description}
                            </p>
                          )}
                        </div>
                        <StatusBadge
                          status={overdue ? 'OVERDUE' : task.status}
                          compact
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6A85]">
                        <div className="flex items-center gap-2">
                          <Avatar
                            src={emp?.avatarUrl}
                            name={emp?.fullName || 'Team'}
                            size="xs"
                          />
                          <span className="font-medium text-[#21113F]">
                            {emp?.fullName || 'Unassigned'}
                          </span>
                        </div>
                        <StatusBadge status={task.priority} compact />
                      </div>

                      <div className="pt-2 border-t border-[#EAE8F3] flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono-num text-[#6E6A85]">
                          Due {formatReadableDate(task.deadline)}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailTask(task)}
                            aria-label="View task details"
                            className="p-2 rounded-lg text-[#6E6A85] hover:text-[#4B19B8] hover:bg-[#F2ECFF] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(task)}
                            aria-label="Edit task"
                            className="p-2 rounded-lg text-[#6E6A85] hover:text-[#4B19B8] hover:bg-[#F2ECFF] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTask(task.id)}
                            aria-label="Delete task"
                            className="p-2 rounded-lg text-[#6E6A85] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tablet / Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[780px]">
                  <thead>
                    <tr className="border-b border-[#EAE8F3] text-xs font-semibold text-[#6E6A85]">
                      <th className="py-3 pr-4">Task Title</th>
                      <th className="py-3 pr-4">Assigned To</th>
                      <th className="py-3 pr-4">Priority</th>
                      <th className="py-3 pr-4">Assigned</th>
                      <th className="py-3 pr-4">Deadline</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Meeting</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F1FA] text-sm">
                    {filteredTasks.map((task) => {
                      const emp = state.users.find((u) => u.id === task.assignedToId);
                      const overdue = isTaskOverdue(task);
                      return (
                        <tr key={task.id} className="hover:bg-[#FAF9FE] transition-colors">
                          <td className="py-3 pr-4 max-w-[220px]">
                            <div className="font-semibold text-[#21113F] truncate">
                              {task.title}
                            </div>
                            <div className="text-xs text-[#6E6A85] truncate">
                              {task.description}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2">
                              <Avatar
                                src={emp?.avatarUrl}
                                name={emp?.fullName || 'Team'}
                                size="xs"
                              />
                              <span className="text-sm text-[#21113F] whitespace-nowrap">
                                {emp?.fullName || 'Unassigned'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={task.priority} compact />
                          </td>
                          <td className="py-3 pr-4 font-mono-num text-xs text-[#6E6A85] whitespace-nowrap">
                            {formatReadableDate(task.assignedDate)}
                          </td>
                          <td className="py-3 pr-4 font-mono-num text-xs text-[#21113F] whitespace-nowrap">
                            {formatReadableDate(task.deadline)}
                          </td>
                          <td className="py-3 pr-4">
                            <StatusBadge
                              status={overdue ? 'OVERDUE' : task.status}
                              compact
                            />
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#4B19B8] max-w-[150px] truncate">
                            {task.relatedMeetingTitle || 'Manual Task'}
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1 justify-end">
                              <button
                                type="button"
                                onClick={() => setDetailTask(task)}
                                aria-label="View task details"
                                className="p-2 rounded-lg text-[#6E6A85] hover:text-[#4B19B8] hover:bg-[#F2ECFF] cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(task)}
                                aria-label="Edit task"
                                className="p-2 rounded-lg text-[#6E6A85] hover:text-[#4B19B8] hover:bg-[#F2ECFF] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteTask(task.id)}
                                aria-label="Delete task"
                                className="p-2 rounded-lg text-[#6E6A85] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Create / Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? 'Edit Task' : 'Create & Assign Task'}
        subtitle="Set deliverables, priority, assignee, and deadline."
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#21113F] mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Deploy Q1 audit log retention policy"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#21113F] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Clear acceptance criteria and deliverables..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#21113F] mb-1">
                Assigned Employee *
              </label>
              <select
                value={form.assignedToId}
                onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
              >
                {approvedEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.designation})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#21113F] mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value as TaskPriority })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
              >
                <option value="HIGH">High Priority</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#21113F] mb-1">
                Deadline *
              </label>
              <input
                type="date"
                required
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#21113F] mb-1">
                Related Meeting (Optional)
              </label>
              <select
                value={form.relatedMeetingId}
                onChange={(e) =>
                  setForm({ ...form, relatedMeetingId: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
              >
                <option value="">Manual Task (None)</option>
                {companyMeetings.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {editingTask && (
            <div>
              <label className="block text-sm font-medium text-[#21113F] mb-1">
                Current Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as TaskStatus })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
              >
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-[#6E6A85] hover:bg-[#F4F3F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#4B19B8] text-white text-sm font-semibold hover:bg-[#5B25D1]"
            >
              {editingTask ? 'Save Changes' : 'Create & Assign'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Task Details Modal */}
      <Modal
        open={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        title={detailTask?.title || 'Task Details'}
        subtitle={detailTask?.relatedMeetingTitle || 'Manual Assignment'}
        maxWidth="lg"
      >
        {detailTask && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                status={isTaskOverdue(detailTask) ? 'OVERDUE' : detailTask.status}
              />
              <StatusBadge status={detailTask.priority} />
            </div>
            <p className="text-sm text-[#4D4766] leading-relaxed bg-[#FAFAFD] p-4 rounded-xl border border-[#EAE8F3]">
              {detailTask.description || 'No additional description provided.'}
            </p>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-[#6E6A85]">Assigned To</div>
                <div className="font-semibold text-[#21113F] mt-0.5">
                  {state.users.find((u) => u.id === detailTask.assignedToId)?.fullName}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6E6A85]">Assigned Date</div>
                <div className="font-mono-num font-semibold text-[#21113F] mt-0.5">
                  {formatReadableDate(detailTask.assignedDate)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6E6A85]">Deadline</div>
                <div className="font-mono-num font-semibold text-[#21113F] mt-0.5">
                  {formatReadableDate(detailTask.deadline)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6E6A85]">Last Updated</div>
                <div className="font-mono-num font-semibold text-[#21113F] mt-0.5">
                  {formatReadableDate(detailTask.updatedAt)}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
