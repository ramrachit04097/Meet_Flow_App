import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Mic,
  Pause,
  Play,
  Square,
  Users,
  Volume2,
} from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { Avatar } from '../common/Avatar';
import { Modal } from '../common/Modal';

export const LiveMeetingRoom: React.FC = () => {
  const {
    state,
    currentUser,
    selectedMeetingId,
    setActiveNav,
    completeMeetingSession,
    showToast,
  } = useMeetFlow();

  const meeting =
    state.meetings.find((m) => m.id === selectedMeetingId) ||
    state.meetings.find(
      (m) =>
        m.companyId === currentUser?.companyId &&
        (m.status === 'IN_PROGRESS' || m.status === 'UPCOMING')
    );

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [recordingState, setRecordingState] = useState<
    'IDLE' | 'RECORDING' | 'PAUSED' | 'STOPPED'
  >('IDLE');
  const [micMode, setMicMode] = useState<'REAL' | 'SIMULATED'>('REAL');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState(meeting?.notes || '');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [newLineSpeaker, setNewLineSpeaker] = useState(currentUser?.fullName || 'Manager');
  const [newLineText, setNewLineText] = useState('');
  const [finishModalOpen, setFinishModalOpen] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Live meeting timer
  useEffect(() => {
    const interval = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Cleanup media stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  if (!currentUser || !meeting) {
    return (
      <div className="bg-white rounded-[22px] p-10 text-center shadow-lg">
        <h2 className="font-display text-lg font-bold text-[#21113F]">
          No active meeting selected
        </h2>
        <button
          type="button"
          onClick={() => setActiveNav('meetings')}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#4B19B8] text-white text-sm font-semibold"
        >
          Back to Meetings
        </button>
      </div>
    );
  }

  const participants = state.users.filter((u) => meeting.participantIds.includes(u.id));

  const formatTimer = (secs: number) => {
    const h = String(Math.floor(secs / 3600)).padStart(2, '0');
    const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const appendTranscriptTimestamp = (speaker: string, text: string) => {
    const stamp = formatTimer(elapsedSeconds);
    const line = `[${stamp}] ${speaker}: ${text}`;
    setLiveTranscript((prev) => (prev ? `${prev}\n${line}` : line));
  };

  const handleStartRecording = async () => {
    if (recordingState === 'PAUSED' && mediaRecorderRef.current?.state === 'paused') {
      mediaRecorderRef.current.resume();
      setRecordingState('RECORDING');
      showToast('Recording resumed.');
      return;
    }

    if (recordingState === 'PAUSED' && micMode === 'SIMULATED') {
      setRecordingState('RECORDING');
      showToast('Recording resumed.');
      return;
    }

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const url = URL.createObjectURL(blob);
          setAudioUrl(url);
          stream.getTracks().forEach((t) => t.stop());
        };

        recorder.start();
        mediaRecorderRef.current = recorder;
        setMicMode('REAL');
        setRecordingState('RECORDING');
        if (!liveTranscript) {
          appendTranscriptTimestamp(
            currentUser.fullName,
            `Started recording "${meeting.title}".`
          );
        }
        showToast('Microphone recording started.');
        return;
      }
    } catch {
      // Graceful fallback when microphone permission is denied or unavailable in sandbox
    }

    setMicMode('SIMULATED');
    setRecordingState('RECORDING');
    if (!liveTranscript) {
      appendTranscriptTimestamp(
        currentUser.fullName,
        `Session capture started for "${meeting.title}".`
      );
    }
    showToast('Browser microphone unavailable — running local session capture mode.', 'info');
  };

  const handlePauseRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
    }
    setRecordingState('PAUSED');
    showToast('Recording paused.', 'info');
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecordingState('STOPPED');
    showToast('Recording stopped and ready for transcript.');
  };

  const handleAddLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLineText.trim()) return;
    appendTranscriptTimestamp(newLineSpeaker, newLineText.trim());
    setNewLineText('');
  };

  const handleConfirmEndMeeting = () => {
    if (recordingState === 'RECORDING' || recordingState === 'PAUSED') {
      handleStopRecording();
    }
    const durationMins = Math.max(1, Math.round(elapsedSeconds / 60));
    completeMeetingSession(
      meeting.id,
      durationMins,
      notes,
      liveTranscript,
      Boolean(audioUrl) || recordingState === 'STOPPED'
    );
    setFinishModalOpen(false);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Bar */}
      <div className="bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 shadow-[0_10px_28px_rgba(17,8,45,0.14)] border border-[#EAE8F3] flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setActiveNav('meetings')}
            className="w-10 h-10 rounded-xl bg-[#F4F2FA] hover:bg-[#EAE5FA] text-[#4B19B8] flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Back to meetings"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-xl font-bold text-[#21113F] truncate">
              {meeting.title}
            </h2>
            <p className="text-xs text-[#6E6A85] mt-0.5 truncate">
              {meeting.date} · {meeting.startTime}–{meeting.endTime} · {participants.length} participants
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Live Recording Indicator — ONLY active while recording */}
          {recordingState === 'RECORDING' && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] animate-pulse" />
              <span>REC · {micMode === 'REAL' ? 'Mic Active' : 'Capture Active'}</span>
            </div>
          )}
          {recordingState === 'PAUSED' && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F4F2FA] border border-[#DFD2FA] text-[#4B19B8] text-xs font-bold">
              <span>Paused</span>
            </div>
          )}

          {/* Meeting Timer */}
          <div className="px-3.5 py-2 rounded-xl bg-[#21113F] text-white font-mono-num text-xs sm:text-sm font-semibold">
            {formatTimer(elapsedSeconds)}
          </div>

          <button
            type="button"
            onClick={() => setFinishModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#20C55E] hover:bg-[#19AF51] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            End Meeting
          </button>
        </div>
      </div>

      {/* Main Meeting Room Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Recording Controls + Participants */}
        <div className="lg:col-span-4 space-y-4 sm:space-y-5">
          <div className="bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_10px_28px_rgba(17,8,45,0.14)] border border-[#EAE8F3]">
            <h3 className="font-display text-base font-bold text-[#21113F]">
              Audio Recording Controls
            </h3>
            <p className="text-xs text-[#6E6A85] mt-1">
              Record meeting audio in your browser and log structured speaker notes.
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={recordingState === 'RECORDING'}
                onClick={handleStartRecording}
                className={`py-2.5 px-2 rounded-xl text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  recordingState === 'RECORDING'
                    ? 'bg-[#F4F2FA] text-[#A899D6] cursor-not-allowed'
                    : 'bg-[#4B19B8] hover:bg-[#5B25D1] text-white shadow'
                }`}
              >
                {recordingState === 'PAUSED' ? (
                  <Play className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
                <span>{recordingState === 'PAUSED' ? 'Resume' : 'Record'}</span>
              </button>

              <button
                type="button"
                disabled={recordingState !== 'RECORDING'}
                onClick={handlePauseRecording}
                className={`py-2.5 px-2 rounded-xl text-xs font-semibold flex flex-col items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                  recordingState !== 'RECORDING'
                    ? 'border-[#EAE8F3] text-[#B8B3CC] cursor-not-allowed'
                    : 'border-[#DFD2FA] bg-[#F3EEFF] text-[#4B19B8] hover:bg-[#E7DCFF]'
                }`}
              >
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </button>

              <button
                type="button"
                disabled={recordingState === 'IDLE' || recordingState === 'STOPPED'}
                onClick={handleStopRecording}
                className={`py-2.5 px-2 rounded-xl text-xs font-semibold flex flex-col items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                  recordingState === 'IDLE' || recordingState === 'STOPPED'
                    ? 'border-[#EAE8F3] text-[#B8B3CC] cursor-not-allowed'
                    : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                }`}
              >
                <Square className="w-4 h-4" />
                <span>Stop</span>
              </button>
            </div>

            {audioUrl && (
              <div className="mt-4 p-3 rounded-xl bg-[#FAFAFD] border border-[#EAE8F3]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#21113F] mb-2">
                  <Volume2 className="w-4 h-4 text-[#4B19B8]" />
                  <span>Recorded Audio Preview</span>
                </div>
                <audio controls src={audioUrl} className="w-full h-9" />
              </div>
            )}
          </div>

          <div className="bg-white rounded-[22px] p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-bold text-[#21113F] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#4B19B8]" />
                <span>Participants ({participants.length + 1})</span>
              </h3>
            </div>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F7F4FF] border border-[#E5DBFC]">
                <div className="flex items-center gap-2.5">
                  <Avatar src={currentUser.avatarUrl} name={currentUser.fullName} size="xs" />
                  <div>
                    <div className="text-xs font-bold text-[#21113F]">
                      {currentUser.fullName}
                    </div>
                    <div className="text-[11px] text-[#6E6A85]">Host · Manager</div>
                  </div>
                </div>
              </div>
              {participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#FAFAFD] border border-[#EAE8F3]"
                >
                  <Avatar src={p.avatarUrl} name={p.fullName} size="xs" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#21113F] truncate">
                      {p.fullName}
                    </div>
                    <div className="text-[11px] text-[#6E6A85] truncate">{p.designation}</div>
                  </div>
                </div>
              ))}
            </div>

            {meeting.agenda && (
              <div className="mt-5 pt-4 border-t border-[#EAE8F3]">
                <div className="text-xs font-bold text-[#21113F] mb-1.5">Agenda</div>
                <p className="text-xs text-[#6E6A85] whitespace-pre-line leading-relaxed">
                  {meeting.agenda}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Meeting Notes & Live Transcript Log */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white rounded-[22px] p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
            <h3 className="font-display text-base font-bold text-[#21113F] mb-2">
              Meeting Notes
            </h3>
            <textarea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Capture key decisions, blockers, and owner commitments during the session..."
              className="w-full p-4 rounded-xl border border-[#DEDAEF] bg-[#FAFAFD] text-sm text-[#21113F] focus:outline-none focus:border-[#4B19B8]"
            />
          </div>

          <div className="bg-white rounded-[22px] p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#21113F]">
                  Live Transcript Log
                </h3>
                <p className="text-xs text-[#6E6A85]">
                  Add speaker-attributed dialogue lines or paste live discussion notes.
                </p>
              </div>
            </div>

            <form onSubmit={handleAddLine} className="flex flex-col sm:flex-row gap-2.5 mb-4">
              <select
                value={newLineSpeaker}
                onChange={(e) => setNewLineSpeaker(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#DEDAEF] bg-[#FAFAFD] text-sm text-[#21113F] sm:w-44 focus:outline-none focus:border-[#4B19B8]"
              >
                <option value={currentUser.fullName}>{currentUser.fullName}</option>
                {participants.map((p) => (
                  <option key={p.id} value={p.fullName}>
                    {p.fullName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newLineText}
                onChange={(e) => setNewLineText(e.target.value)}
                placeholder="Log spoken action item or decision (e.g. Alex will update API docs by Friday)..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-[#DEDAEF] bg-[#FAFAFD] text-sm text-[#21113F] focus:outline-none focus:border-[#4B19B8]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                Add Line
              </button>
            </form>

            <textarea
              rows={8}
              value={liveTranscript}
              onChange={(e) => setLiveTranscript(e.target.value)}
              placeholder="[00:00:12] Speaker: Transcript lines will appear here..."
              className="w-full p-4 rounded-xl border border-[#DEDAEF] bg-[#FAFAFD] font-mono-num text-xs leading-relaxed text-[#21113F] focus:outline-none focus:border-[#4B19B8]"
            />
          </div>
        </div>
      </div>

      {/* End Meeting Confirmation Modal */}
      <Modal
        open={finishModalOpen}
        onClose={() => setFinishModalOpen(false)}
        title="Complete Meeting & Save Transcript"
        subtitle="Save your session notes and transcript for review and AI task extraction."
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#E9F9EF] border border-[#C6F0D6] flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#20C55E] shrink-0 mt-0.5" />
            <div className="text-sm text-[#15803D]">
              Session duration: <strong className="font-mono-num">{formatTimer(elapsedSeconds)}</strong>.
              Ending this meeting marks it as Completed and opens your saved transcript.
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setFinishModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-[#6E6A85] hover:bg-[#F4F3F9]"
            >
              Keep Meeting Open
            </button>
            <button
              type="button"
              onClick={handleConfirmEndMeeting}
              className="px-5 py-2.5 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-sm font-semibold shadow"
            >
              Save &amp; View Transcript
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
