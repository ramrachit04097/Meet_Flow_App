import React, { useState } from 'react';
import { Calendar, Clock, FileText, Users } from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { Meeting } from '../../types';
import { formatReadableDate } from '../../utils/dateUtils';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';

export const EmployeeMeetingsPage: React.FC = () => {
  const { state, currentUser } = useMeetFlow();
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);

  if (!currentUser) return null;

  const permittedMeetings = state.meetings.filter(
    (m) =>
      m.companyId === currentUser.companyId &&
      m.status !== 'CANCELLED' &&
      m.participantIds.includes(currentUser.id)
  );

  const selectedTranscript = selectedMeeting
    ? state.transcripts.find((t) => t.meetingId === selectedMeeting.id)
    : null;
  const selectedAnalysis = selectedMeeting
    ? state.aiAnalyses.find((a) => a.meetingId === selectedMeeting.id)
    : null;

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
        <div className="pb-4 border-b border-[#EAE8F3]">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#21113F]">
            My Meetings
          </h2>
          <p className="text-xs sm:text-sm text-[#6E6A85] mt-0.5">
            View upcoming sessions you are invited to, meeting agendas, and shared post-meeting summaries.
          </p>
        </div>

        {permittedMeetings.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#6E6A85]">
            You are not currently listed on any scheduled company meetings.
          </div>
        ) : (
          <div className="mt-4 sm:mt-5 grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {permittedMeetings.map((m) => {
              const organizer = state.users.find((u) => u.id === m.createdBy);
              return (
                <div
                  key={m.id}
                  className="p-4 sm:p-5 rounded-2xl border border-[#EAE8F3] bg-[#FAFAFD] flex flex-col justify-between gap-3.5 sm:gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#21113F]">
                        {m.title}
                      </h3>
                      <StatusBadge status={m.status} compact />
                    </div>
                    <p className="text-sm text-[#6E6A85] mt-1.5">{m.description}</p>
                    <div className="mt-3 space-y-1 text-xs text-[#4D4766]">
                      <div className="flex items-center gap-1.5 font-mono-num">
                        <Calendar className="w-3.5 h-3.5 text-[#4B19B8]" />
                        <span>
                          {formatReadableDate(m.date)} · {m.startTime}–{m.endTime}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#20C55E]" />
                        <span>Host: {organizer?.fullName || 'Manager'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EAE8F3] flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSelectedMeeting(m)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F2ECFF] hover:bg-[#E5DAFD] text-[#4B19B8] text-xs font-semibold cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>View Agenda &amp; Summary</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selectedMeeting)}
        onClose={() => setSelectedMeeting(null)}
        title={selectedMeeting?.title || 'Meeting Details'}
        subtitle={
          selectedMeeting
            ? `${formatReadableDate(selectedMeeting.date)} · ${selectedMeeting.startTime}–${selectedMeeting.endTime}`
            : ''
        }
        maxWidth="xl"
      >
        {selectedMeeting && (
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-bold text-[#21113F] mb-1.5">Agenda</h4>
              <p className="text-sm text-[#4D4766] whitespace-pre-line p-3.5 rounded-xl bg-[#FAFAFD] border border-[#EAE8F3]">
                {selectedMeeting.agenda || 'No agenda provided.'}
              </p>
            </div>

            {selectedAnalysis && (
              <div>
                <h4 className="text-xs font-bold text-[#21113F] mb-1.5">
                  Shared Meeting Summary
                </h4>
                <p className="text-sm text-[#4D4766] p-3.5 rounded-xl bg-[#F3EEFF] border border-[#DFD2FA]">
                  {selectedAnalysis.summary}
                </p>
              </div>
            )}

            {selectedTranscript && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <h4 className="text-xs font-bold text-[#21113F]">
                    Transcript (Read-Only)
                  </h4>
                  <span className="text-xs font-mono-num text-[#6E6A85] flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {selectedTranscript.durationLabel}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAFAFD] border border-[#EAE8F3] max-h-56 overflow-y-auto text-xs text-[#4D4766] whitespace-pre-line leading-relaxed">
                  {selectedTranscript.content}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
