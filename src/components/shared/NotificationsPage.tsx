import React, { useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';

export const NotificationsPage: React.FC = () => {
  const {
    state,
    currentUser,
    markNotificationRead,
    markAllNotificationsRead,
    setActiveNav,
  } = useMeetFlow();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');

  if (!currentUser) return null;

  const myNotifs = state.notifications.filter(
    (n) => n.recipientId === currentUser.id
  );
  const unreadCount = myNotifs.filter((n) => !n.read).length;
  const visibleNotifs =
    filter === 'UNREAD' ? myNotifs.filter((n) => !n.read) : myNotifs;

  return (
    <div className="bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-[#EAE8F3]">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#21113F]">
            Notification Centre
          </h2>
          <p className="text-xs sm:text-sm text-[#6E6A85] mt-0.5">
            {unreadCount} unread notification{unreadCount === 1 ? '' : 's'} for your account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex gap-1 p-1 rounded-xl bg-[#F4F2FA]">
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                filter === 'ALL'
                  ? 'bg-white text-[#21113F] shadow-sm'
                  : 'text-[#6E6A85]'
              }`}
            >
              All ({myNotifs.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('UNREAD')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                filter === 'UNREAD'
                  ? 'bg-white text-[#21113F] shadow-sm'
                  : 'text-[#6E6A85]'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>
      </div>

      {visibleNotifs.length === 0 ? (
        <div className="py-10 text-center">
          <Bell className="w-10 h-10 text-[#A899D6] mx-auto mb-3" />
          <div className="font-display text-base font-bold text-[#21113F]">
            {filter === 'UNREAD' ? 'No unread notifications' : 'No notifications yet'}
          </div>
          <p className="text-sm text-[#6E6A85] mt-1">
            Updates on approvals, tasks, deadlines, and meetings will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-4 sm:mt-5 space-y-3">
          {visibleNotifs.map((n) => (
            <div
              key={n.id}
              className={`p-3.5 sm:p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 sm:gap-4 transition-all ${
                n.read
                  ? 'bg-white border-[#EAE8F3]'
                  : 'bg-[#F6F3FF] border-[#D8C7FA]'
              }`}
            >
              <div
                onClick={() => {
                  markNotificationRead(n.id);
                  if (n.targetSection) setActiveNav(n.targetSection);
                }}
                className="flex-1 min-w-0 sm:min-w-[240px] cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold text-[#21113F]">
                    {n.title}
                  </span>
                  {!n.read && (
                    <span className="px-2 py-0.5 rounded-md bg-[#20C55E] text-[#0E2F1B] text-[10px] font-bold">
                      New
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#4D4766] mt-1">{n.message}</p>
                <span className="inline-block mt-1.5 text-xs font-mono-num text-[#6E6A85]">
                  {n.createdAt}
                </span>
              </div>

              {!n.read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EAE8F3] bg-white hover:bg-[#F4F2FA] text-xs font-semibold text-[#4B19B8] cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Mark as read</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
