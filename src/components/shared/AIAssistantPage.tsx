import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, Trash2 } from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';

export const AIAssistantPage: React.FC = () => {
  const { state, currentUser, sendAssistantMessage, clearAssistantHistory } =
    useMeetFlow();
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const history = currentUser ? state.chatHistories[currentUser.id] || [] : [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history.length]);

  if (!currentUser) return null;

  const isManager = currentUser.role === 'MANAGER';

  const suggestedPrompts = isManager
    ? [
        'Which tasks are overdue?',
        'Show pending employee approvals',
        'Summarize recent meetings',
        'Show team productivity',
        'What deadlines are coming up?',
      ]
    : [
        'Show my task statuses',
        'What are my upcoming deadlines?',
        'Do I have unread notifications?',
        'Summarize my pending work',
      ];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendAssistantMessage(input);
    setInput('');
  };

  return (
    <div className="bg-white rounded-[18px] sm:rounded-[20px] shadow-[0_10px_28px_rgba(17,8,45,0.14)] border border-[#EAE8F3] flex flex-col h-[calc(100dvh-9rem)] min-h-[420px] max-h-[760px] overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#EAE8F3] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#F2ECFF] text-[#4B19B8] flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#21113F] truncate">
              MeetFlow {isManager ? 'Manager' : 'Personal'} AI Assistant
            </h2>
            <p className="text-xs text-[#6E6A85] line-clamp-1">
              {isManager
                ? 'Ask about company employees, tasks, overdue work, meeting summaries, and team productivity.'
                : 'Ask about your assigned tasks, upcoming deadlines, statuses, and notifications.'}
            </p>
          </div>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={clearAssistantHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EAE8F3] hover:bg-[#FEF2F2] hover:text-[#DC2626] text-xs font-semibold text-[#6E6A85] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Chat</span>
          </button>
        )}
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#FAFAFD]">
        {history.length === 0 ? (
          <div className="max-w-lg mx-auto text-center py-8">
            <div className="w-14 h-14 rounded-2xl bg-[#F2ECFF] text-[#4B19B8] flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-7 h-7" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#21113F]">
              How can I help you today, {currentUser.fullName.split(' ')[0]}?
            </h3>
            <p className="text-sm text-[#6E6A85] mt-1">
              Select a suggested prompt below or ask a question about your{' '}
              {isManager ? 'company operations' : 'assigned work'}.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {suggestedPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendAssistantMessage(prompt)}
                  className="px-3.5 py-2 rounded-xl bg-white border border-[#EAE8F3] hover:border-[#4B19B8] hover:text-[#4B19B8] text-xs font-semibold text-[#3B3459] shadow-sm transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          history.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'USER' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  msg.sender === 'USER'
                    ? 'bg-[#4B19B8] text-white shadow-sm'
                    : 'bg-white text-[#21113F] border border-[#EAE8F3] shadow-sm'
                }`}
              >
                <div>{msg.text}</div>
                <div
                  className={`mt-1.5 text-[10px] font-mono-num ${
                    msg.sender === 'USER' ? 'text-indigo-200' : 'text-[#6E6A85]'
                  }`}
                >
                  {msg.timestamp}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts Bar when chat active */}
      {history.length > 0 && (
        <div className="px-6 py-2 bg-white border-t border-[#F1EFF8] flex items-center gap-2 overflow-x-auto">
          {suggestedPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendAssistantMessage(prompt)}
              className="px-3 py-1 rounded-lg bg-[#F4F2FA] hover:bg-[#E7DCFF] text-[11px] font-semibold text-[#4B19B8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={handleSend}
        className="p-4 bg-white border-t border-[#EAE8F3] flex items-center gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            isManager
              ? 'Ask about team tasks, overdue items, or meeting summaries...'
              : 'Ask about your tasks, deadlines, or notifications...'
          }
          className="flex-1 px-4 py-2.5 rounded-xl border border-[#DEDAEF] bg-[#FAFAFD] text-sm text-[#21113F] focus:outline-none focus:border-[#4B19B8]"
        />
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-sm font-semibold flex items-center gap-2 shadow cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
};
