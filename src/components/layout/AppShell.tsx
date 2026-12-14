import React, { useState } from 'react';
import {
  Bell,
  Bot,
  CalendarClock,
  CheckSquare,
  ChevronDown,
  FileText,
  Home,
  LogOut,
  Menu,
  Settings,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { NavSection } from '../../types';
import { Avatar } from '../common/Avatar';
import { MeetFlowLogo } from '../common/MeetFlowLogo';

interface AppShellProps {
  children: React.ReactNode;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    state,
    currentUser,
    activeNav,
    setActiveNav,
    logout,
    toast,
  } = useMeetFlow();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  if (!currentUser) return null;

  const isManager = currentUser.role === 'MANAGER';

  const unreadNotifs = state.notifications.filter(
    (n) => n.recipientId === currentUser.id && !n.read
  );
  const pendingEmployeesCount = state.users.filter(
    (u) =>
      u.companyId === currentUser.companyId &&
      u.role === 'EMPLOYEE' &&
      u.status === 'PENDING'
  ).length;

  const managerMainNav: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: <Home className="w-[18px] h-[18px]" /> },
    {
      id: 'employees',
      label: 'Employees',
      icon: <Users className="w-[18px] h-[18px]" />,
      badge: pendingEmployeesCount > 0 ? pendingEmployeesCount : undefined,
    },
    { id: 'meetings', label: 'Meetings', icon: <CalendarClock className="w-[18px] h-[18px]" /> },
    { id: 'transcripts', label: 'Transcripts', icon: <FileText className="w-[18px] h-[18px]" /> },
    { id: 'tasks', label: 'Tasks', icon: <CheckSquare className="w-[18px] h-[18px]" /> },
    { id: 'assistant', label: 'AI Assistant', icon: <Bot className="w-[18px] h-[18px]" /> },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="w-[18px] h-[18px]" />,
      badge: unreadNotifs.length > 0 ? unreadNotifs.length : undefined,
    },
  ];

  const employeeMainNav: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: <Home className="w-[18px] h-[18px]" /> },
    { id: 'tasks', label: 'My Tasks', icon: <CheckSquare className="w-[18px] h-[18px]" /> },
    { id: 'meetings', label: 'Meetings', icon: <CalendarClock className="w-[18px] h-[18px]" /> },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="w-[18px] h-[18px]" />,
      badge: unreadNotifs.length > 0 ? unreadNotifs.length : undefined,
    },
    { id: 'assistant', label: 'AI Assistant', icon: <Bot className="w-[18px] h-[18px]" /> },
    { id: 'profile', label: 'Profile', icon: <UserIcon className="w-[18px] h-[18px]" /> },
  ];

  const mainNav = isManager ? managerMainNav : employeeMainNav;

  const isNavActive = (id: NavSection) => {
    if (id === 'meetings' && activeNav === 'live_meeting') return true;
    return activeNav === id;
  };

  const handleNavigate = (nav: NavSection) => {
    setActiveNav(nav);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  };

  const SidebarContent = () => (
    <div className="h-full flex flex-col justify-between py-6 pl-4">
      <div>
        <div className="px-2 pb-7">
          <MeetFlowLogo size="md" />
          <p className="mt-2 text-[11px] text-indigo-200/75 truncate pl-0.5">
            {currentUser.companyName}
          </p>
        </div>

        <nav aria-label="Primary" className="space-y-1">
          {mainNav.map((item) => {
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center justify-between gap-3 py-2.5 pl-4 pr-4 text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-[#32146D] rounded-l-2xl shadow-[0_6px_18px_rgba(17,8,45,0.18)] font-semibold'
                    : 'text-indigo-100/85 hover:text-white hover:bg-white/10 rounded-l-2xl'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <span className={active ? 'text-[#4B19B8]' : 'text-indigo-200'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                      active
                        ? 'bg-[#4B19B8] text-white'
                        : 'bg-[#20C55E] text-[#0E2F1B]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-6 border-t border-white/10 mr-4 space-y-1">
        <button
          type="button"
          onClick={() => handleNavigate('settings')}
          className={`w-full flex items-center gap-3 py-2.5 px-4 text-sm font-medium rounded-xl transition-all cursor-pointer ${
            activeNav === 'settings'
              ? 'bg-white text-[#32146D] font-semibold shadow-sm'
              : 'text-indigo-100/85 hover:text-white hover:bg-white/10'
          }`}
        >
          <Settings className="w-[18px] h-[18px]" />
          <span>Settings</span>
        </button>

        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-3 py-2.5 px-4 text-sm font-medium text-indigo-100/85 hover:text-white hover:bg-white/10 rounded-xl transition-all cursor-pointer"
        >
          <LogOut className="w-[18px] h-[18px]" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full relative bg-gradient-to-br from-[#190C33] via-[#241247] to-[#1A0D38] p-2 sm:p-4 lg:p-6 flex justify-center">
      {/* Subtle atmospheric glow matching reference dashboard */}
      <div
        className="pointer-events-none fixed top-0 left-1/4 w-[500px] h-[500px] rounded-full opacity-20 blur-[140px]"
        style={{ background: 'radial-gradient(circle, #20C55E 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none fixed bottom-0 right-1/5 w-[560px] h-[560px] rounded-full opacity-30 blur-[150px]"
        style={{ background: 'radial-gradient(circle, #6334D5 0%, transparent 70%)' }}
      />

      {/* Main Rounded Indigo Shell Container */}
      <div className="relative z-10 w-full max-w-[1440px] rounded-[28px] bg-[#362871]/95 border border-white/10 shadow-[0_32px_90px_rgba(10,4,28,0.62)] p-3 sm:p-4 lg:p-5 flex gap-4 lg:gap-6 min-h-[calc(100vh-3rem)]">
        {/* Desktop Royal Purple Sidebar */}
        <aside className="hidden lg:block w-[240px] shrink-0 rounded-[22px] bg-gradient-to-b from-[#4C19BA] via-[#41169F] to-[#321286] shadow-[0_14px_34px_rgba(17,8,45,0.35)] overflow-hidden">
          <SidebarContent />
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#14082B]/70 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-[264px] h-full bg-gradient-to-b from-[#4C19BA] to-[#321286] shadow-2xl z-10">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-5 right-4 w-8 h-8 rounded-lg bg-white/10 text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
              <SidebarContent />
            </aside>
          </div>
        )}

        {/* Main Viewport */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Header */}
          <header className="flex flex-wrap items-center justify-between gap-4 px-1 sm:px-2 pb-5">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden w-10 h-10 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-xl sm:text-2xl lg:text-[28px] font-bold text-white tracking-tight truncate">
                  Welcome back, {currentUser.fullName.split(' ')[0]}!
                </h1>
                <p className="text-xs sm:text-sm text-indigo-200/80 mt-0.5 truncate">
                  {isManager
                    ? "Here's what's happening with your team today."
                    : "Here's your work overview."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 justify-end">
              {/* Notification Icon */}
              <button
                type="button"
                onClick={() => handleNavigate('notifications')}
                aria-label="Notifications"
                className="relative w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#20C55E] text-[#0E2F1B] text-[10px] font-bold flex items-center justify-center tabular-nums shadow">
                    {unreadNotifs.length}
                  </span>
                )}
              </button>

              {/* Profile Avatar + Dropdown */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((o) => !o)}
                  className="flex items-center gap-2 p-1 pr-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Account menu"
                >
                  <Avatar
                    src={currentUser.avatarUrl}
                    name={currentUser.fullName}
                    size="sm"
                  />
                  <ChevronDown className="w-4 h-4 text-indigo-100" />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-[#EAE8F3] py-2 z-40">
                    <div className="px-4 py-2.5 border-b border-[#EAE8F3]">
                      <div className="text-sm font-bold text-[#21113F] truncate">
                        {currentUser.fullName}
                      </div>
                      <div className="text-xs text-[#6E6A85] truncate">
                        {currentUser.designation}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNavigate('profile')}
                      className="w-full text-left px-4 py-2 text-sm text-[#21113F] hover:bg-[#F5F2FF] flex items-center gap-2.5"
                    >
                      <UserIcon className="w-4 h-4 text-[#4B19B8]" />
                      <span>Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate('settings')}
                      className="w-full text-left px-4 py-2 text-sm text-[#21113F] hover:bg-[#F5F2FF] flex items-center gap-2.5"
                    >
                      <Settings className="w-4 h-4 text-[#4B19B8]" />
                      <span>Settings</span>
                    </button>
                    <div className="my-1 border-t border-[#EAE8F3]" />
                    <button
                      type="button"
                      onClick={logout}
                      className="w-full text-left px-4 py-2 text-sm text-[#DC2626] hover:bg-[#FEF2F2] flex items-center gap-2.5"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>

      {/* Global Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-[0_14px_32px_rgba(17,8,45,0.35)] border text-sm font-medium flex items-center gap-2.5 max-w-sm ${
            toast.type === 'error'
              ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
              : toast.type === 'info'
              ? 'bg-[#F3EEFF] text-[#32146D] border-[#D8C7FA]'
              : 'bg-white text-[#21113F] border-[#C6F0D6]'
          }`}
        >
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              toast.type === 'error'
                ? 'bg-[#DC2626]'
                : toast.type === 'info'
                ? 'bg-[#4B19B8]'
                : 'bg-[#20C55E]'
            }`}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};
