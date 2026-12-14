import React, { useState } from 'react';
import { LoginScreen } from './components/auth/LoginScreen';
import { SignupScreen } from './components/auth/SignupScreen';
import { MeetFlowLogo } from './components/common/MeetFlowLogo';
import { EmployeeMeetingsPage } from './components/employee/EmployeeMeetingsPage';
import { EmployeeOverview } from './components/employee/EmployeeOverview';
import { EmployeeTasksPage } from './components/employee/EmployeeTasksPage';
import { AppShell } from './components/layout/AppShell';
import { EmployeeManagement } from './components/manager/EmployeeManagement';
import { LiveMeetingRoom } from './components/manager/LiveMeetingRoom';
import { ManagerOverview } from './components/manager/ManagerOverview';
import { ManagerTasksPage } from './components/manager/ManagerTasksPage';
import { MeetingsPage } from './components/manager/MeetingsPage';
import { TranscriptsPage } from './components/manager/TranscriptsPage';
import { AIAssistantPage } from './components/shared/AIAssistantPage';
import { NotificationsPage } from './components/shared/NotificationsPage';
import { SettingsProfilePage } from './components/shared/SettingsProfilePage';
import { MeetFlowProvider, useMeetFlow } from './context/MeetFlowContext';

const MeetFlowRouter: React.FC = () => {
  const { currentUser, activeNav, authBooting } = useMeetFlow();
  const [authView, setAuthView] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');
  const [loginNotice, setLoginNotice] = useState<string | null>(null);

  if (authBooting) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-[#190C33] via-[#241247] to-[#1A0D38] flex flex-col items-center justify-center gap-4 text-white">
        <MeetFlowLogo size="lg" />
        <p className="text-sm text-indigo-200/80">Connecting to MeetFlow workspace...</p>
      </div>
    );
  }

  if (!currentUser) {
    if (authView === 'SIGNUP') {
      return (
        <SignupScreen
          onBackToLogin={(notice) => {
            setLoginNotice(notice || null);
            setAuthView('LOGIN');
          }}
        />
      );
    }
    return (
      <LoginScreen
        onGoSignup={() => {
          setLoginNotice(null);
          setAuthView('SIGNUP');
        }}
        noticeMessage={loginNotice}
      />
    );
  }

  const isManager = currentUser.role === 'MANAGER';

  const renderContent = () => {
    if (isManager) {
      switch (activeNav) {
        case 'overview':
          return <ManagerOverview />;
        case 'employees':
          return <EmployeeManagement />;
        case 'meetings':
          return <MeetingsPage />;
        case 'live_meeting':
          return <LiveMeetingRoom />;
        case 'transcripts':
          return <TranscriptsPage />;
        case 'tasks':
          return <ManagerTasksPage />;
        case 'assistant':
          return <AIAssistantPage />;
        case 'notifications':
          return <NotificationsPage />;
        case 'profile':
          return <SettingsProfilePage key="profile" initialTab="profile" />;
        case 'settings':
          return <SettingsProfilePage key="settings" initialTab="settings" />;
        default:
          return <ManagerOverview />;
      }
    }

    // Employee role-restricted routing
    switch (activeNav) {
      case 'overview':
        return <EmployeeOverview />;
      case 'tasks':
        return <EmployeeTasksPage />;
      case 'meetings':
        return <EmployeeMeetingsPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'assistant':
        return <AIAssistantPage />;
      case 'profile':
        return <SettingsProfilePage key="profile" initialTab="profile" />;
      case 'settings':
        return <SettingsProfilePage key="settings" initialTab="settings" />;
      default:
        return <EmployeeOverview />;
    }
  };

  return <AppShell>{renderContent()}</AppShell>;
};

export default function App() {
  return (
    <MeetFlowProvider>
      <MeetFlowRouter />
    </MeetFlowProvider>
  );
}
