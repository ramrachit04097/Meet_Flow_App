import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ListChecks,
  Save,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { AIExtractedTask, TaskPriority } from '../../types';
import { formatReadableDate } from '../../utils/dateUtils';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';

interface MeetingTranscriptModalProps {
  meetingId: string | null;
  onClose: () => void;
}

export const MeetingTranscriptModal: React.FC<MeetingTranscriptModalProps> = ({
  meetingId,
  onClose,
}) => {
  const {
    state,
    currentUser,
    saveTranscript,
    deleteTranscripts,
    runAIAnalysis,
    updateAIExtractedTask,
    removeAIExtractedTask,
    approveAIExtractedTask,
    assignAIExtractedTask,
    setActiveNav,
    showToast,
  } = useMeetFlow();

  const transcript = meetingId
    ? state.transcripts.find(
        (t) => t.meetingId === meetingId && t.companyId === currentUser?.companyId
      ) || null
    : null;

  const meeting = meetingId
    ? state.meetings.find((m) => m.id === meetingId) || null
    : null;

  const activeReport = meetingId
    ? state.aiAnalyses.find((a) => a.meetingId === meetingId) || null
    : null;

  const approvedEmployees = state.users.filter(
    (u) =>
      u.companyId === currentUser?.companyId &&
      u.role === 'EMPLOYEE' &&
      u.status === 'APPROVED'
  );

  const [draftContent, setDraftContent] = useState(transcript?.content || '');
  const [isEditing, setIsEditing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingTask, setEditingTask] = useState<AIExtractedTask | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    suggestedEmployeeId: '',
    priority: 'MEDIUM' as TaskPriority,
    suggestedDeadline: '',
  });

  useEffect(() => {
    setDraftContent(transcript?.content || '');
    setIsEditing(false);
    setAnalyzing(false);
    setConfirmingDelete(false);
    setEditingTask(null);
  }, [meetingId, transcript?.id, transcript?.content]);

  if (!currentUser || !meetingId || !transcript || !meeting) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftContent);
      showToast('Transcript copied to clipboard.');
    } catch {
      showToast('Could not access clipboard.', 'error');
    }
  };

  const handleDownload = () => {
    const filename = `${(meeting.title || 'meeting-transcript')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.txt`;
    const blob = new Blob(
      [
        `MeetFlow Transcript\nMeeting: ${meeting.title}\nDate: ${meeting.date}\nDuration: ${transcript.durationLabel}\n\n${draftContent}`,
      ],
      { type: 'text/plain;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Transcript downloaded.');
  };

  const handleSave = async () => {
    await saveTranscript(transcript.meetingId, draftContent);
    setIsEditing(false);
  };

  const handleAnalyzeWithAI = async () => {
    if (draftContent !== transcript.content) {
      await saveTranscript(transcript.meetingId, draftContent);
    }
    setAnalyzing(true);
    window.setTimeout(() => {
      runAIAnalysis(transcript.meetingId);
      setAnalyzing(false);
    }, 550);
  };

  const handleDeleteTranscript = async () => {
    setDeleting(true);
    try {
      const ok = await deleteTranscripts([transcript.id], false);
      if (ok) {
        onClose();
      }
    } finally {
      setDeleting(false);
    }
  };

  const openTaskEditModal = (t: AIExtractedTask) => {
    setEditingTask(t);
    setEditForm({
      title: t.title,
      description: t.description,
      suggestedEmployeeId: t.suggestedEmployeeId || approvedEmployees[0]?.id || '',
      priority: t.priority,
      suggestedDeadline: t.suggestedDeadline,
    });
  };

  const saveTaskEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReport || !editingTask) return;
    void updateAIExtractedTask(activeReport.id, editingTask.id, {
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      suggestedEmployeeId: editForm.suggestedEmployeeId,
      priority: editForm.priority,
      suggestedDeadline: editForm.suggestedDeadline,
    });
    setEditingTask(null);
    showToast('Suggested task updated.');
  };

  const participantNames = meeting.participantIds
    .map((id) => state.users.find((u) => u.id === id)?.fullName)
    .filter(Boolean)
    .join(', ');

  return (
    <>
      <Modal
        open={Boolean(meetingId && transcript)}
        onClose={onClose}
        title={meeting.title}
        subtitle="Review transcript, export notes, or run AI analysis to extract tasks."
        maxWidth="2xl"
      >
        <div className="space-y-4 sm:space-y-5">
          {/* Metadata + Analyze CTA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#EAE8F3]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#6E6A85]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#4B19B8]" />
                {formatReadableDate(meeting.date)}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <Clock className="w-3.5 h-3.5 text-[#20C55E]" />
                Duration: {transcript.durationLabel}
              </span>
              {participantNames && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#4B19B8]" />
                  {participantNames}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={analyzing}
              onClick={handleAnalyzeWithAI}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {analyzing
                  ? 'Analyzing...'
                  : activeReport
                  ? 'Re-analyze with AI'
                  : 'Analyze with AI'}
              </span>
            </button>
          </div>

          {/* Transcript Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditing((e) => !e)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  isEditing
                    ? 'bg-[#F3EEFF] border-[#4B19B8] text-[#4B19B8]'
                    : 'bg-white border-[#EAE8F3] text-[#4D4766] hover:bg-[#FAFAFD]'
                }`}
              >
                {isEditing ? 'Preview Mode' : 'Edit Transcript'}
              </button>
              {isEditing && (
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#20C55E] hover:bg-[#19AF51] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE8F3] hover:bg-[#F5F2FF] text-xs font-semibold text-[#4D4766] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE8F3] hover:bg-[#F5F2FF] text-xs font-semibold text-[#4D4766] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>

            {!confirmingDelete ? (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#B91C1C] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Transcript</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteTranscript}
                  className="px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  {deleting ? 'Deleting...' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmingDelete(false)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#6E6A85] hover:bg-[#F4F3F9] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Transcript Content */}
          {isEditing ? (
            <textarea
              rows={10}
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              className="w-full p-4 rounded-2xl border border-[#4B19B8] bg-[#FAFAFD] font-mono-num text-xs leading-relaxed text-[#21113F] focus:outline-none"
            />
          ) : (
            <div className="p-4 rounded-2xl border border-[#EAE8F3] bg-[#FAFAFD] max-h-60 overflow-y-auto divide-y divide-[#F1EFF8]">
              {draftContent.split('\n').map((line, i) => (
                <p key={i} className="py-1 text-sm text-[#21113F] leading-relaxed">
                  {line}
                </p>
              ))}
            </div>
          )}

          {/* Individual AI Analysis Report & Action Items */}
          {activeReport && (
            <div className="pt-4 border-t border-[#EAE8F3] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#4B19B8]" />
                  <h3 className="font-display text-base font-bold text-[#21113F]">
                    AI Transcript Analysis
                  </h3>
                </div>
                <span className="text-xs font-mono-num text-[#6E6A85]">
                  Generated {activeReport.generatedAt}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAFAFD] border border-[#EAE8F3]">
                <h4 className="font-display text-xs font-bold text-[#21113F] mb-1">
                  Meeting Summary
                </h4>
                <p className="text-sm text-[#4D4766] leading-relaxed">
                  {activeReport.summary}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#FAFAFD] border border-[#EAE8F3]">
                  <h4 className="font-display text-xs font-bold text-[#21113F] mb-2">
                    Important Discussion Points
                  </h4>
                  <ul className="space-y-1.5">
                    {activeReport.discussionPoints.map((pt, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-[#4D4766]"
                      >
                        <span className="w-4 h-4 rounded-full bg-[#F2ECFF] text-[#4B19B8] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FAFAFD] border border-[#EAE8F3]">
                  <h4 className="font-display text-xs font-bold text-[#21113F] mb-2">
                    Decisions Made
                  </h4>
                  <ul className="space-y-1.5">
                    {activeReport.decisionsMade.map((dec, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-[#4D4766]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#20C55E] shrink-0 mt-0.5" />
                        <span>{dec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-[#21113F]">
                    Extracted Action Items
                  </h4>
                  <span className="text-xs font-semibold text-[#4B19B8] tabular-nums">
                    {activeReport.suggestedTasks.length} suggested
                  </span>
                </div>

                {activeReport.suggestedTasks.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#6E6A85] rounded-xl bg-[#FAFAFD] border border-[#EAE8F3]">
                    No suggested tasks remain for this transcript.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {activeReport.suggestedTasks.map((task) => (
                      <div
                        key={task.id}
                        className={`p-3.5 rounded-2xl border ${
                          task.assigned
                            ? 'bg-[#F4FDF7] border-[#BBEFD0]'
                            : task.approved
                            ? 'bg-[#F7F4FF] border-[#D7C7FA]'
                            : 'bg-[#FAFAFD] border-[#EAE8F3]'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <StatusBadge status={task.priority} compact />
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  task.assigned
                                    ? 'bg-[#20C55E] text-white'
                                    : task.approved
                                    ? 'bg-[#4B19B8] text-white'
                                    : 'bg-[#ECE8F8] text-[#4B19B8]'
                                }`}
                              >
                                {task.assigned
                                  ? 'Approved & Assigned'
                                  : task.approved
                                  ? 'Approved · Ready to Assign'
                                  : 'Awaiting Approval'}
                              </span>
                            </div>
                            <h5 className="font-display text-sm font-bold text-[#21113F]">
                              {task.title}
                            </h5>
                            <p className="text-xs text-[#4D4766] mt-0.5">{task.description}</p>
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#6E6A85]">
                              <span>
                                Assignee:{' '}
                                <strong className="text-[#21113F]">
                                  {state.users.find((u) => u.id === task.suggestedEmployeeId)
                                    ?.fullName || 'Select assignee'}
                                </strong>
                              </span>
                              <span className="font-mono-num">
                                Due:{' '}
                                <strong className="text-[#21113F]">
                                  {formatReadableDate(task.suggestedDeadline)}
                                </strong>
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {!task.assigned && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openTaskEditModal(task)}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#EAE8F3] bg-white hover:bg-[#F5F2FF] text-xs font-semibold text-[#4D4766] cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void removeAIExtractedTask(activeReport.id, task.id)
                                  }
                                  className="px-2.5 py-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#B91C1C] cursor-pointer"
                                >
                                  Remove
                                </button>
                              </>
                            )}

                            {!task.approved && !task.assigned && (
                              <button
                                type="button"
                                onClick={() =>
                                  void approveAIExtractedTask(activeReport.id, task.id)
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-xs font-semibold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                            )}

                            {task.approved && !task.assigned && (
                              <button
                                type="button"
                                onClick={() =>
                                  void assignAIExtractedTask(activeReport.id, task.id)
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#20C55E] hover:bg-[#19AF51] text-white text-xs font-semibold cursor-pointer"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>Assign</span>
                              </button>
                            )}

                            {task.assigned && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  setActiveNav('tasks');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#E9F9EF] text-[#15803D] text-xs font-semibold cursor-pointer"
                              >
                                <ListChecks className="w-3.5 h-3.5" />
                                <span>View in Tasks</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        title="Edit Suggested Task"
        subtitle="Adjust title, owner, priority, or deadline before approving."
        maxWidth="lg"
      >
        <form onSubmit={saveTaskEdit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#21113F] mb-1">
              Task Title
            </label>
            <input
              type="text"
              required
              value={editForm.title}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#21113F] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={editForm.description}
              onChange={(e) =>
                setEditForm({ ...editForm, description: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#21113F] mb-1">
                Assign To
              </label>
              <select
                value={editForm.suggestedEmployeeId}
                onChange={(e) =>
                  setEditForm({ ...editForm, suggestedEmployeeId: e.target.value })
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
              >
                {approvedEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#21113F] mb-1">
                Priority
              </label>
              <select
                value={editForm.priority}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    priority: e.target.value as TaskPriority,
                  })
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
              >
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#21113F] mb-1">
                Deadline
              </label>
              <input
                type="date"
                required
                value={editForm.suggestedDeadline}
                onChange={(e) =>
                  setEditForm({ ...editForm, suggestedDeadline: e.target.value })
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditingTask(null)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-[#6E6A85] hover:bg-[#F4F3F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#4B19B8] text-white text-sm font-semibold hover:bg-[#5B25D1]"
            >
              Save Task Changes
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};
