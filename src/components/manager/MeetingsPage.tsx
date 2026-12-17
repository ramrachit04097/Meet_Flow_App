import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  Play,
  Plus,
  Trash2,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { Meeting } from '../../types';
import { formatReadableDate, getTodayISO } from '../../utils/dateUtils';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';
import { MeetingTranscriptModal } from './MeetingTranscriptModal';

export const MeetingsPage: React.FC = () => {
  const {
    state,
    currentUser,
    createMeeting,
    startInstantMeeting,
    updateMeeting,
    cancelMeeting,
    deleteMeetings,
    startMeetingSession,
    selectedMeetingId,
    setSelectedMeetingId,
    openScheduleModalOnMeetings,
    setOpenScheduleModalOnMeetings,
  } = useMeetFlow();

  const [modalOpen, setModalOpen] = useState(false);
  const [instantModalOpen, setInstantModalOpen] = useState(false);
  const [startingInstant, setStartingInstant] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [filter, setFilter] = useState<'ALL' | 'UPCOMING' | 'COMPLETED'>('ALL');
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteMode, setDeleteMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDeleteMode, setConfirmDeleteMode] = useState<'SELECTED' | 'ALL' | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [transcriptMeetingId, setTranscriptMeetingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    date: getTodayISO(),
    startTime: '10:00',
    endTime: '10:45',
    participantIds: [] as string[],
    agenda: '',
  });

  const [instantForm, setInstantForm] = useState({
    title: 'Instant Team Sync',
    participantIds: [] as string[],
    agenda: '',
  });

  const approvedEmployees = state.users.filter(
    (u) =>
      u.companyId === currentUser?.companyId &&
      u.role === 'EMPLOYEE' &&
      u.status === 'APPROVED'
  );

  useEffect(() => {
    if (openScheduleModalOnMeetings && currentUser) {
      setEditingMeeting(null);
      setForm({
        title: '',
        description: '',
        date: getTodayISO(),
        startTime: '10:00',
        endTime: '10:45',
        participantIds: approvedEmployees.slice(0, 2).map((e) => e.id),
        agenda: '',
      });
      setFormError(null);
      setModalOpen(true);
      setOpenScheduleModalOnMeetings(false);
    }
  }, [openScheduleModalOnMeetings, currentUser, approvedEmployees, setOpenScheduleModalOnMeetings]);

  useEffect(() => {
    if (!selectedMeetingId || !currentUser) return;
    const hasTr = state.transcripts.some(
      (t) => t.meetingId === selectedMeetingId && t.companyId === currentUser.companyId
    );
    if (hasTr) {
      setTranscriptMeetingId(selectedMeetingId);
      setSelectedMeetingId(null);
    }
  }, [selectedMeetingId, state.transcripts, currentUser, setSelectedMeetingId]);

  if (!currentUser) return null;

  const companyMeetings = state.meetings.filter(
    (m) => m.companyId === currentUser.companyId
  );
  const upcoming = companyMeetings.filter((m) => m.status === 'UPCOMING');
  const completed = companyMeetings.filter((m) => m.status === 'COMPLETED');

  const filtered = companyMeetings.filter((m) => {
    if (filter === 'UPCOMING') return m.status === 'UPCOMING' || m.status === 'IN_PROGRESS';
    if (filter === 'COMPLETED') return m.status === 'COMPLETED';
    return true;
  });

  const openCreateModal = () => {
    setEditingMeeting(null);
    setForm({
      title: '',
      description: '',
      date: getTodayISO(),
      startTime: '10:00',
      endTime: '10:45',
      participantIds: approvedEmployees.slice(0, 2).map((e) => e.id),
      agenda: '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openInstantModal = () => {
    setInstantForm({
      title: 'Instant Team Sync',
      participantIds: approvedEmployees.map((e) => e.id),
      agenda: '',
    });
    setInstantModalOpen(true);
  };

  const openEditModal = (m: Meeting) => {
    setEditingMeeting(m);
    setForm({
      title: m.title,
      description: m.description,
      date: m.date,
      startTime: m.startTime,
      endTime: m.endTime,
      participantIds: m.participantIds,
      agenda: m.agenda,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const toggleParticipant = (id: string) => {
    setForm((prev) => ({
      ...prev,
      participantIds: prev.participantIds.includes(id)
        ? prev.participantIds.filter((p) => p !== id)
        : [...prev.participantIds, id],
    }));
  };

  const toggleInstantParticipant = (id: string) => {
    setInstantForm((prev) => ({
      ...prev,
      participantIds: prev.participantIds.includes(id)
        ? prev.participantIds.filter((p) => p !== id)
        : [...prev.participantIds, id],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.date || !form.startTime || !form.endTime) {
      setFormError('Please provide meeting title, date, start time, and end time.');
      return;
    }
    if (form.participantIds.length === 0) {
      setFormError('Select at least one participant.');
      return;
    }

    if (editingMeeting) {
      updateMeeting(editingMeeting.id, {
        title: form.title.trim(),
        description: form.description.trim(),
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        participantIds: form.participantIds,
        agenda: form.agenda.trim(),
      });
    } else {
      createMeeting({
        title: form.title.trim(),
        description: form.description.trim(),
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        participantIds: form.participantIds,
        agenda: form.agenda.trim(),
      });
    }
    setModalOpen(false);
  };

  const handleStartInstant = async (e: React.FormEvent) => {
    e.preventDefault();
    setStartingInstant(true);
    try {
      await startInstantMeeting(
        instantForm.title,
        instantForm.participantIds,
        instantForm.agenda
      );
      setInstantModalOpen(false);
    } finally {
      setStartingInstant(false);
    }
  };

  const toggleSelectMeeting = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const visibleIds = filtered.map((m) => m.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteMode) return;
    setDeleting(true);
    try {
      const ok =
        confirmDeleteMode === 'ALL'
          ? await deleteMeetings([], true)
          : await deleteMeetings(selectedIds, false);
      if (ok) {
        setSelectedIds([]);
        setDeleteMode(false);
        setConfirmDeleteMode(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  const statCards = [
    {
      label: 'Total Meetings',
      value: companyMeetings.length,
      icon: <CalendarClock className="w-5 h-5 text-[#4B19B8]" />,
      bg: 'bg-[#F2ECFF]',
    },
    {
      label: 'Upcoming Meetings',
      value: upcoming.length,
      icon: <Clock className="w-5 h-5 text-[#6334D5]" />,
      bg: 'bg-[#F2ECFF]',
    },
    {
      label: 'Completed Meetings',
      value: completed.length,
      icon: <CheckCircle2 className="w-5 h-5 text-[#20C55E]" />,
      bg: 'bg-[#E9F9EF]',
    },
    {
      label: 'Transcripts Ready',
      value: state.transcripts.filter((t) => t.companyId === currentUser.companyId).length,
      icon: <FileText className="w-5 h-5 text-[#20C55E]" />,
      bg: 'bg-[#E9F9EF]',
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-[16px] sm:rounded-[18px] p-3.5 sm:p-4 shadow-[0_8px_24px_rgba(17,8,45,0.12)] border border-[#EAE8F3] flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs font-medium text-[#6E6A85] truncate">{s.label}</div>
              <div className="font-display text-xl sm:text-2xl font-bold text-[#21113F] mt-1 tabular-nums">
                {s.value}
              </div>
            </div>
            <div className={`w-10 h-10 rounded-full ${s.bg} flex items-center justify-center shrink-0`}>
              {s.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Meetings Container */}
      <div className="bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_10px_28px_rgba(17,8,45,0.14)] border border-[#EAE8F3]">
        <div className="pb-4 border-b border-[#EAE8F3]">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#21113F]">
            Meeting Schedule &amp; Recording Hub
          </h2>
          <p className="text-xs sm:text-sm text-[#6E6A85] mt-0.5">
            Schedule sessions, start instant meetings, and turn discussions into transcripts.
          </p>
        </div>

        {/* Single Responsive Filter & Action Bar */}
        <div className="mt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(['ALL', 'UPCOMING', 'COMPLETED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab
                    ? 'bg-[#4B19B8] text-white'
                    : 'bg-[#F4F2FA] text-[#6E6A85] hover:text-[#21113F]'
                }`}
              >
                {tab === 'ALL'
                  ? 'All Meetings'
                  : tab === 'UPCOMING'
                  ? 'Upcoming & Live'
                  : 'Completed'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openInstantModal}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-[#20C55E] hover:bg-[#19AF51] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>Instant Meeting</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Schedule Meeting</span>
            </button>
            {companyMeetings.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDeleteMode((prev) => !prev);
                  setSelectedIds([]);
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  deleteMode
                    ? 'bg-[#DC2626] border-[#DC2626] text-white'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C] hover:bg-[#FEE2E2]'
                }`}
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>{deleteMode ? 'Done' : 'Delete'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Select & Delete Action Bar */}
        {deleteMode && companyMeetings.length > 0 && (
          <div className="mt-3.5 p-3 sm:p-3.5 rounded-xl bg-[#FFF5F5] border border-[#FECACA] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              {filtered.length > 0 && (
                <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#7F1D1D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    className="w-4 h-4 accent-[#DC2626] rounded cursor-pointer"
                  />
                  <span>Select all shown</span>
                </label>
              )}
              <span className="text-xs font-medium text-[#991B1B] tabular-nums">
                {selectedIds.length} selected
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => setConfirmDeleteMode('SELECTED')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected ({selectedIds.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteMode('ALL')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#FCA5A5] bg-white hover:bg-[#FEE2E2] text-[#B91C1C] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Delete All ({companyMeetings.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteMode(false);
                  setSelectedIds([]);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#6E6A85] hover:bg-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Meetings Grid */}
        {filtered.length === 0 ? (
          <div className="py-12 text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F2ECFF] text-[#6334D5] flex items-center justify-center mx-auto mb-3">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="font-display text-base font-bold text-[#21113F]">
              No meetings found
            </div>
            <p className="text-xs sm:text-sm text-[#6E6A85] mt-1 max-w-sm mx-auto">
              Start an instant meeting or schedule a session using the controls above.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((m) => {
              const hasTranscript = state.transcripts.some((t) => t.meetingId === m.id);
              const participantNames = m.participantIds
                .map((id) => state.users.find((u) => u.id === id)?.fullName)
                .filter(Boolean);
              const isSelected = selectedIds.includes(m.id);

              return (
                <div
                  key={m.id}
                  onClick={deleteMode ? () => toggleSelectMeeting(m.id) : undefined}
                  className={`p-4 sm:p-5 rounded-[16px] border transition-all flex flex-col justify-between gap-3.5 ${
                    deleteMode ? 'cursor-pointer' : ''
                  } ${
                    deleteMode && isSelected
                      ? 'bg-[#FFF5F5] border-[#DC2626] ring-1 ring-[#DC2626]/25'
                      : 'bg-[#FAFAFD] border-[#EAE8F3] hover:border-[#C5B3F7]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {deleteMode && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectMeeting(m.id)}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Select ${m.title}`}
                            className="mt-1 w-4 h-4 accent-[#DC2626] rounded shrink-0 cursor-pointer"
                          />
                        )}
                        <h3 className="font-display text-base font-bold text-[#21113F]">
                          {m.title}
                        </h3>
                      </div>
                      <StatusBadge status={m.status} compact />
                    </div>
                    <p className="text-sm text-[#6E6A85] mt-1.5 line-clamp-2">
                      {m.description || 'No description added.'}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4D4766]">
                      <span className="inline-flex items-center gap-1.5 font-mono-num">
                        <Calendar className="w-3.5 h-3.5 text-[#4B19B8]" />
                        {formatReadableDate(m.date)} · {m.startTime}–{m.endTime}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#20C55E]" />
                        {participantNames.join(', ') || 'No participants'}
                      </span>
                    </div>
                  </div>

                  {!deleteMode && (
                    <div className="pt-3 border-t border-[#EAE8F3] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {(m.status === 'UPCOMING' || m.status === 'IN_PROGRESS') && (
                          <button
                            type="button"
                            onClick={() => startMeetingSession(m.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>{m.status === 'IN_PROGRESS' ? 'Resume Meeting' : 'Start Meeting'}</span>
                          </button>
                        )}

                        {hasTranscript && (
                          <button
                            type="button"
                            onClick={() => setTranscriptMeetingId(m.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#E9F9EF] hover:bg-[#D5F5E1] text-[#15803D] text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>View Transcript</span>
                          </button>
                        )}
                      </div>

                      {m.status === 'UPCOMING' && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(m)}
                            aria-label="Edit meeting"
                            className="p-2 rounded-lg text-[#6E6A85] hover:text-[#4B19B8] hover:bg-[#F2ECFF] transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => cancelMeeting(m.id)}
                            aria-label="Cancel meeting"
                            className="p-2 rounded-lg text-[#6E6A85] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Meeting Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMeeting ? 'Edit Scheduled Meeting' : 'Schedule New Meeting'}
        subtitle="Set meeting details, agenda, and team participants."
        maxWidth="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#21113F] mb-1">
              Meeting Title *
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Q1 Security & Telemetry Review"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#21113F] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief goal and expected outcomes..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#21113F] mb-1">
                Date *
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#21113F] mb-1">
                Start Time *
              </label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#21113F] mb-1">
                End Time *
              </label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#21113F] mb-1.5">
              Meeting Participants *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-3 rounded-xl border border-[#DEDAEF] bg-[#FAFAFD]">
              {approvedEmployees.map((emp) => {
                const selected = form.participantIds.includes(emp.id);
                return (
                  <label
                    key={emp.id}
                    className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer text-sm ${
                      selected ? 'bg-[#F2ECFF] text-[#32146D] font-medium' : 'text-[#4D4766]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleParticipant(emp.id)}
                      className="accent-[#4B19B8]"
                    />
                    <span className="truncate">{emp.fullName}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#21113F] mb-1">
              Meeting Agenda
            </label>
            <textarea
              rows={3}
              value={form.agenda}
              onChange={(e) => setForm({ ...form, agenda: e.target.value })}
              placeholder="1. Review current metrics&#10;2. Assign release blockers"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
            />
          </div>

          {formError && (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] p-3 rounded-xl border border-[#FECACA]">
              {formError}
            </p>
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
              className="px-5 py-2 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-sm font-semibold shadow"
            >
              {editingMeeting ? 'Save Changes' : 'Schedule Meeting'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Start Instant Meeting Modal */}
      <Modal
        open={instantModalOpen}
        onClose={() => setInstantModalOpen(false)}
        title="Start Instant Meeting"
        subtitle="Launch a live meeting session right now and begin capturing audio or transcript notes."
        maxWidth="lg"
      >
        <form onSubmit={handleStartInstant} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#21113F] mb-1">
              Meeting Title
            </label>
            <input
              type="text"
              required
              value={instantForm.title}
              onChange={(e) =>
                setInstantForm({ ...instantForm, title: e.target.value })
              }
              placeholder="e.g. Urgent Release Sync"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#21113F] mb-1.5">
              Participants
            </label>
            {approvedEmployees.length === 0 ? (
              <p className="text-xs text-[#6E6A85] p-3 rounded-xl border border-[#DEDAEF] bg-[#FAFAFD]">
                No approved employees yet. You can still start the meeting now.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-3 rounded-xl border border-[#DEDAEF] bg-[#FAFAFD]">
                {approvedEmployees.map((emp) => {
                  const selected = instantForm.participantIds.includes(emp.id);
                  return (
                    <label
                      key={emp.id}
                      className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer text-sm ${
                        selected
                          ? 'bg-[#F2ECFF] text-[#32146D] font-medium'
                          : 'text-[#4D4766]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleInstantParticipant(emp.id)}
                        className="accent-[#4B19B8]"
                      />
                      <span className="truncate">{emp.fullName}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#21113F] mb-1">
              Quick Agenda (Optional)
            </label>
            <textarea
              rows={2}
              value={instantForm.agenda}
              onChange={(e) =>
                setInstantForm({ ...instantForm, agenda: e.target.value })
              }
              placeholder="Topics to cover during this instant sync..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setInstantModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-[#6E6A85] hover:bg-[#F4F3F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={startingInstant}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#20C55E] hover:bg-[#19AF51] disabled:opacity-60 text-white text-sm font-semibold shadow cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>{startingInstant ? 'Starting...' : 'Start Now'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Meetings Modal */}
      <Modal
        open={Boolean(confirmDeleteMode)}
        onClose={() => {
          if (!deleting) setConfirmDeleteMode(null);
        }}
        title={
          confirmDeleteMode === 'ALL'
            ? 'Delete All Meetings'
            : `Delete ${selectedIds.length} Meeting${selectedIds.length === 1 ? '' : 's'}`
        }
        subtitle="This action permanently removes the selected meeting records."
        maxWidth="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4D4766] leading-relaxed">
            {confirmDeleteMode === 'ALL'
              ? `Are you sure you want to delete all ${companyMeetings.length} meetings in your workspace? Any linked transcripts and AI analyses will also be removed, while existing assigned tasks remain intact.`
              : `Are you sure you want to permanently delete ${selectedIds.length} selected meeting${
                  selectedIds.length === 1 ? '' : 's'
                }? Any linked transcripts and AI analyses for those meetings will also be removed.`}
          </p>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmDeleteMode(null)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-[#6E6A85] hover:bg-[#F4F3F9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-sm font-semibold shadow-sm cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>
                {deleting
                  ? 'Deleting...'
                  : confirmDeleteMode === 'ALL'
                  ? 'Delete All'
                  : 'Delete Selected'}
              </span>
            </button>
          </div>
        </div>
      </Modal>

      <MeetingTranscriptModal
        meetingId={transcriptMeetingId}
        onClose={() => setTranscriptMeetingId(null)}
      />
    </div>
  );
};
