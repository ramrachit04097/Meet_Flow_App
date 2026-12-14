import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  FileText,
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

export const TranscriptsPage: React.FC = () => {
  const {
    state,
    currentUser,
    selectedMeetingId,
    setSelectedMeetingId,
    saveTranscript,
    runAIAnalysis,
    updateAIExtractedTask,
    removeAIExtractedTask,
    approveAIExtractedTask,
    assignAIExtractedTask,
    setActiveNav,
    showToast,
  } = useMeetFlow();

  const companyTranscripts = state.transcripts.filter(
    (t) => t.companyId === currentUser?.companyId
  );

  const activeTranscript =
    companyTranscripts.find((t) => t.meetingId === selectedMeetingId) ||
    companyTranscripts[0] ||
    null;

  const linkedMeeting = activeTranscript
    ? state.meetings.find((m) => m.id === activeTranscript.meetingId)
    : null;

  const activeReport = activeTranscript
    ? state.aiAnalyses.find((a) => a.meetingId === activeTranscript.meetingId) || null
    : null;

  const approvedEmployees = state.users.filter(
    (u) =>
      u.companyId === currentUser?.companyId &&
      u.role === 'EMPLOYEE' &&
      u.status === 'APPROVED'
  );

  const [draftContent, setDraftContent] = useState(activeTranscript?.content || '');
  const [isEditing, setIsEditing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [editingTask, setEditingTask] = useState<AIExtractedTask | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    suggestedEmployeeId: '',
    priority: 'MEDIUM' as TaskPriority,
    suggestedDeadline: '',
  });

  useEffect(() => {
    setDraftContent(activeTranscript?.content || '');
    setIsEditing(false);
    setAnalyzing(false);
    setEditingTask(null);
  }, [activeTranscript?.id, activeTranscript?.content]);

  if (!currentUser) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftContent);
      showToast('Transcript copied to clipboard.');
    } catch {
      showToast('Could not access clipboard.', 'error');
    }
  };

  const handleDownload = () => {
    const filename = `${(linkedMeeting?.title || 'meeting-transcript')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.txt`;
    const blob = new Blob(
      [
        `MeetFlow Transcript\nMeeting: ${linkedMeeting?.title || 'Session'}\nDate: ${
          linkedMeeting?.date || ''
        }\nDuration: ${activeTranscript?.durationLabel || ''}\n\n${draftContent}`,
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
    if (!activeTranscript) return;
    await saveTranscript(activeTranscript.meetingId, draftContent);
    setIsEditing(false);
  };

  const handleAnalyzeWithAI = async () => {
    if (!activeTranscript) return;
    if (draftContent !== activeTranscript.content) {
      await saveTranscript(activeTranscript.meetingId, draftContent);
    }
    setAnalyzing(true);
    window.setTimeout(() => {
      runAIAnalysis(activeTranscript.meetingId);
      setAnalyzing(false);
    }, 550);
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
    updateAIExtractedTask(activeReport.id, editingTask.id, {
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      suggestedEmployeeId: editForm.suggestedEmployeeId,
      priority: editForm.priority,
      suggestedDeadline: editForm.suggestedDeadline,
    });
    setEditingTask(null);
    showToast('Suggested task updated.');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Linked Meetings Sidebar */}
      <div className="lg:col-span-4 bg-white rounded-[22px] p-5 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
        <h2 className="font-display text-lg font-bold text-[#21113F] mb-1">
          Meeting Transcripts
        </h2>
        <p className="text-xs text-[#6E6A85] mb-4">
          Select a transcript to inspect, edit, or analyze with AI.
        </p>

        {companyTranscripts.length === 0 ? (
          <div className="py-10 text-center">
            <FileText className="w-10 h-10 text-[#A899D6] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#21113F]">No transcripts yet</p>
            <p className="text-xs text-[#6E6A85] mt-1">
              Start and complete a meeting to generate a transcript.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {companyTranscripts.map((tr) => {
              const mtg = state.meetings.find((m) => m.id === tr.meetingId);
              const hasReport = state.aiAnalyses.some((a) => a.meetingId === tr.meetingId);
              const isSelected = activeTranscript?.id === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => setSelectedMeetingId(tr.meetingId)}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#F3EEFF] border-[#4B19B8]'
                      : 'bg-[#FAFAFD] border-[#EAE8F3] hover:border-[#C5B3F7]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display text-sm font-bold text-[#21113F] truncate">
                      {mtg?.title || 'Meeting Transcript'}
                    </div>
                    {hasReport && (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E9F9EF] text-[#15803D]">
                        <Sparkles className="w-2.5 h-2.5" />
                        Analyzed
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-[#6E6A85]">
                    <span>{mtg ? formatReadableDate(mtg.date) : tr.updatedAt}</span>
                    <span>·</span>
                    <span className="font-mono-num">{tr.durationLabel}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Transcript Workspace & Individual AI Analysis */}
      <div className="lg:col-span-8 space-y-5">
        <div className="bg-white rounded-[22px] p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
          {!activeTranscript || !linkedMeeting ? (
            <div className="py-16 text-center">
              <FileText className="w-12 h-12 text-[#A899D6] mx-auto mb-3" />
              <h3 className="font-display text-lg font-bold text-[#21113F]">
                Select a meeting transcript
              </h3>
              <p className="text-sm text-[#6E6A85] mt-1">
                Choose a completed meeting on the left or record a new session from Meetings.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#EAE8F3]">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#21113F]">
                    {linkedMeeting.title}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#6E6A85]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#4B19B8]" />
                      {formatReadableDate(linkedMeeting.date)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono-num">
                      <Clock className="w-3.5 h-3.5 text-[#20C55E]" />
                      Duration: {activeTranscript.durationLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#4B19B8]" />
                      {linkedMeeting.participantIds
                        .map((id) => state.users.find((u) => u.id === id)?.fullName)
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={analyzing}
                  onClick={handleAnalyzeWithAI}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] disabled:opacity-60 text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {analyzing
                      ? 'Analyzing Transcript...'
                      : activeReport
                      ? 'Re-analyze with AI'
                      : 'Analyze with AI'}
                  </span>
                </button>
              </div>

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center justify-end gap-2">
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

              {/* Transcript Body */}
              {isEditing ? (
                <textarea
                  rows={14}
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  className="w-full p-4 rounded-2xl border border-[#4B19B8] bg-[#FAFAFD] font-mono-num text-xs leading-relaxed text-[#21113F] focus:outline-none"
                />
              ) : (
                <div className="p-5 rounded-2xl border border-[#EAE8F3] bg-[#FAFAFD] max-h-[380px] overflow-y-auto divide-y divide-[#F1EFF8]">
                  {draftContent.split('\n').map((line, i) => (
                    <p key={i} className="py-1 text-sm text-[#21113F] leading-relaxed">
                      {line}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Individual AI Analysis & Manager Task Review for Selected Transcript */}
        {activeTranscript && activeReport && (
          <div className="space-y-5">
            {/* Summary, Key Points, Decisions */}
            <div className="bg-white rounded-[22px] p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EAE8F3]">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#4B19B8]" />
                  <h3 className="font-display text-lg font-bold text-[#21113F]">
                    AI Transcript Analysis
                  </h3>
                </div>
                <span className="text-xs font-mono-num text-[#6E6A85]">
                  Generated {activeReport.generatedAt}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAFAFD] border border-[#EAE8F3]">
                <h4 className="font-display text-sm font-bold text-[#21113F] mb-1.5">
                  Meeting Summary
                </h4>
                <p className="text-sm text-[#4D4766] leading-relaxed">
                  {activeReport.summary}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#FAFAFD] border border-[#EAE8F3]">
                  <h4 className="font-display text-sm font-bold text-[#21113F] mb-2">
                    Important Discussion Points
                  </h4>
                  <ul className="space-y-2">
                    {activeReport.discussionPoints.map((pt, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-[#4D4766]"
                      >
                        <span className="w-5 h-5 rounded-full bg-[#F2ECFF] text-[#4B19B8] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAFAFD] border border-[#EAE8F3]">
                  <h4 className="font-display text-sm font-bold text-[#21113F] mb-2">
                    Decisions Made
                  </h4>
                  <ul className="space-y-2">
                    {activeReport.decisionsMade.map((dec, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-[#4D4766]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#20C55E] shrink-0 mt-0.5" />
                        <span>{dec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Suggested Actionable Tasks Review */}
            <div className="bg-white rounded-[22px] p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAE8F3]">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#21113F]">
                    Extracted Action Items — Manager Review
                  </h3>
                  <p className="text-xs text-[#6E6A85] mt-0.5">
                    Edit, approve, or assign extracted tasks directly from this transcript.
                  </p>
                </div>
                <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#F2ECFF] text-[#4B19B8]">
                  {activeReport.suggestedTasks.length} suggested tasks
                </span>
              </div>

              {activeReport.suggestedTasks.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#6E6A85]">
                  No suggested tasks remain for this transcript.
                </div>
              ) : (
                <div className="mt-4 space-y-3.5">
                  {activeReport.suggestedTasks.map((task) => (
                    <div
                      key={task.id}
                      className={`p-5 rounded-2xl border transition-all ${
                        task.assigned
                          ? 'bg-[#F4FDF7] border-[#BBEFD0]'
                          : task.approved
                          ? 'bg-[#F7F4FF] border-[#D7C7FA]'
                          : 'bg-[#FAFAFD] border-[#EAE8F3]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex-1 min-w-[240px]">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <StatusBadge status={task.priority} compact />
                            {task.assigned ? (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#20C55E] text-white">
                                Approved &amp; Assigned
                              </span>
                            ) : task.approved ? (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#4B19B8] text-white">
                                Approved · Ready to Assign
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECE8F8] text-[#4B19B8]">
                                Awaiting Manager Approval
                              </span>
                            )}
                          </div>

                          <h4 className="font-display text-base font-bold text-[#21113F]">
                            {task.title}
                          </h4>
                          <p className="text-sm text-[#4D4766] mt-1">{task.description}</p>

                          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#6E6A85]">
                            <span>
                              Assignee:{' '}
                              <strong className="text-[#21113F]">
                                {state.users.find((u) => u.id === task.suggestedEmployeeId)
                                  ?.fullName || 'Select assignee'}
                              </strong>
                            </span>
                            <span className="font-mono-num">
                              Deadline:{' '}
                              <strong className="text-[#21113F]">
                                {formatReadableDate(task.suggestedDeadline)}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {!task.assigned && (
                            <>
                              <button
                                type="button"
                                onClick={() => openTaskEditModal(task)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#EAE8F3] bg-white hover:bg-[#F5F2FF] text-xs font-semibold text-[#4D4766] cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  removeAIExtractedTask(activeReport.id, task.id)
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#B91C1C] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Remove</span>
                              </button>
                            </>
                          )}

                          {!task.approved && !task.assigned && (
                            <button
                              type="button"
                              onClick={() =>
                                approveAIExtractedTask(activeReport.id, task.id)
                              }
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-xs font-semibold shadow-sm cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                          )}

                          {task.approved && !task.assigned && (
                            <button
                              type="button"
                              onClick={() =>
                                assignAIExtractedTask(activeReport.id, task.id)
                              }
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#20C55E] hover:bg-[#19AF51] text-white text-xs font-semibold shadow-sm cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Assign Task</span>
                            </button>
                          )}

                          {task.assigned && (
                            <button
                              type="button"
                              onClick={() => setActiveNav('tasks')}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E9F9EF] text-[#15803D] text-xs font-semibold cursor-pointer"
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

      {/* Edit Suggested Task Modal */}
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
    </div>
  );
};

