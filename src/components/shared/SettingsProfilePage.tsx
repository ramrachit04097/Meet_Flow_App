import React, { useState } from 'react';
import {
  Building2,
  Camera,
  Lock,
  LogOut,
  Save,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { Avatar } from '../common/Avatar';

const PRESET_AVATARS = [
  '/src/assets/images/avatar_manager_elena_1797190159465.jpg',
  '/src/assets/images/avatar_emp_marcus_1797190160285.jpg',
  '/src/assets/images/avatar_emp_priya_1797190160330.jpg',
  '/src/assets/images/avatar_emp_david_1797190161366.jpg',
];

interface SettingsProfilePageProps {
  initialTab?: 'profile' | 'settings';
}

export const SettingsProfilePage: React.FC<SettingsProfilePageProps> = ({
  initialTab = 'profile',
}) => {
  const {
    state,
    currentUser,
    updateProfile,
    updateNotificationPrefs,
    changePassword,
    updateCompanyInfo,
    logout,
  } = useMeetFlow();

  const [tab, setTab] = useState<'profile' | 'settings'>(initialTab);
  const company = state.companies.find((c) => c.id === currentUser?.companyId);

  const [profileForm, setProfileForm] = useState({
    fullName: currentUser?.fullName || '',
    designation: currentUser?.designation || '',
    companyEmail: currentUser?.companyEmail || '',
    personalEmail: currentUser?.personalEmail || '',
    avatarUrl: currentUser?.avatarUrl || '',
  });

  const [companyForm, setCompanyForm] = useState({
    name: company?.name || '',
    registrationId: company?.registrationId || '',
    industry: company?.industry || '',
  });

  const [passForm, setPassForm] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [passMsg, setPassMsg] = useState<{ text: string; ok: boolean } | null>(null);

  if (!currentUser) return null;

  const isManager = currentUser.role === 'MANAGER';

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfileForm((p) => ({ ...p, avatarUrl: reader.result as string }));
        void updateProfile({ avatarUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    void updateProfile(profileForm);
  };

  const handleCompanySave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isManager) return;
    void updateCompanyInfo(companyForm);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (passForm.next !== passForm.confirm) {
      setPassMsg({ text: 'New passwords do not match.', ok: false });
      return;
    }
    const res = await changePassword(passForm.current, passForm.next);
    if (!res.ok) {
      setPassMsg({ text: res.error || 'Could not update password.', ok: false });
      return;
    }
    setPassForm({ current: '', next: '', confirm: '' });
    setPassMsg({ text: 'Password updated successfully.', ok: true });
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3] flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#21113F]">
            Profile &amp; Account Settings
          </h2>
          <p className="text-xs sm:text-sm text-[#6E6A85] mt-0.5">
            Manage personal details, security credentials, notification preferences, and workspace info.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex w-full sm:w-auto gap-1.5 p-1 rounded-xl bg-[#F4F2FA]">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'profile'
                ? 'bg-[#4B19B8] text-white shadow-sm'
                : 'text-[#6E6A85] hover:text-[#21113F]'
            }`}
          >
            Personal Profile
          </button>
          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'settings'
                ? 'bg-[#4B19B8] text-white shadow-sm'
                : 'text-[#6E6A85] hover:text-[#21113F]'
            }`}
          >
            Security &amp; Preferences
          </button>
        </div>
      </div>

      {tab === 'profile' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          <div className="lg:col-span-7 bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
            <h3 className="font-display text-base font-bold text-[#21113F] flex items-center gap-2 mb-5">
              <UserIcon className="w-4 h-4 text-[#4B19B8]" />
              <span>Personal Information</span>
            </h3>

            <div className="flex flex-wrap items-center gap-4 pb-5 mb-5 border-b border-[#EAE8F3]">
              <Avatar
                src={profileForm.avatarUrl}
                name={profileForm.fullName || currentUser.fullName}
                size="xl"
              />
              <div>
                <div className="text-sm font-bold text-[#21113F]">
                  {currentUser.fullName}
                </div>
                <div className="text-xs text-[#6E6A85] mb-2.5">
                  {currentUser.role === 'MANAGER'
                    ? 'Manager Account'
                    : `Employee · ${currentUser.employeeId}`}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F2ECFF] hover:bg-[#E7DCFF] text-[#4B19B8] text-xs font-semibold cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                  <div className="flex items-center gap-1.5">
                    {PRESET_AVATARS.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setProfileForm((p) => ({ ...p, avatarUrl: url }));
                          void updateProfile({ avatarUrl: url });
                        }}
                        className="w-7 h-7 rounded-full overflow-hidden border border-[#DEDAEF] hover:border-[#4B19B8] cursor-pointer"
                        title="Use preset portrait"
                      >
                        <img
                          src={url}
                          alt="Preset portrait"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#21113F] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profileForm.fullName}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, fullName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#21113F] mb-1">
                    Designation
                  </label>
                  <input
                    type="text"
                    value={profileForm.designation}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, designation: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#21113F] mb-1">
                    Company Email
                  </label>
                  <input
                    type="email"
                    value={profileForm.companyEmail}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, companyEmail: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#21113F] mb-1">
                    Personal Email
                  </label>
                  <input
                    type="email"
                    value={profileForm.personalEmail}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, personalEmail: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-sm font-semibold shadow-sm cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Profile</span>
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3] flex flex-col justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#21113F] flex items-center gap-2 mb-4">
                <Building2 className="w-4 h-4 text-[#20C55E]" />
                <span>Company Information</span>
              </h3>

              {isManager ? (
                <form onSubmit={handleCompanySave} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Company Name
                    </label>
                    <input
                      type="text"
                      value={companyForm.name}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, name: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Registration ID
                    </label>
                    <input
                      type="text"
                      value={companyForm.registrationId}
                      onChange={(e) =>
                        setCompanyForm({
                          ...companyForm,
                          registrationId: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Industry
                    </label>
                    <input
                      type="text"
                      value={companyForm.industry}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, industry: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-xl bg-[#20C55E] hover:bg-[#19AF51] text-white text-sm font-semibold cursor-pointer"
                  >
                    Update Company Info
                  </button>
                </form>
              ) : (
                <div className="space-y-3 text-sm p-4 rounded-xl bg-[#FAFAFD] border border-[#EAE8F3]">
                  <div>
                    <div className="text-xs text-[#6E6A85]">Organization</div>
                    <div className="font-semibold text-[#21113F]">
                      {company?.name || currentUser.companyName}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#6E6A85]">Industry</div>
                    <div className="font-medium text-[#21113F]">
                      {company?.industry || 'Enterprise'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#6E6A85]">Workspace Access</div>
                    <div className="font-medium text-[#15803D]">
                      Approved Team Member
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-[#EAE8F3] flex items-center justify-between">
              <span className="text-xs text-[#6E6A85]">User ID: {currentUser.userId}</span>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          <div className="lg:col-span-6 bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
            <h3 className="font-display text-base font-bold text-[#21113F] flex items-center gap-2 mb-4">
              <Lock className="w-4 h-4 text-[#4B19B8]" />
              <span>Change Password</span>
            </h3>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#21113F] mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={passForm.current}
                  onChange={(e) =>
                    setPassForm({ ...passForm, current: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#21113F] mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={passForm.next}
                  onChange={(e) => setPassForm({ ...passForm, next: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#21113F] mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={passForm.confirm}
                  onChange={(e) =>
                    setPassForm({ ...passForm, confirm: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                />
              </div>

              {passMsg && (
                <p
                  className={`text-xs p-3 rounded-xl border ${
                    passMsg.ok
                      ? 'bg-[#E9F9EF] border-[#C6F0D6] text-[#15803D]'
                      : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                  }`}
                >
                  {passMsg.text}
                </p>
              )}

              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-sm font-semibold cursor-pointer"
              >
                Update Password
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3] flex flex-col justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#21113F] flex items-center gap-2 mb-4">
                <ShieldCheck className="w-4 h-4 text-[#20C55E]" />
                <span>Notification Preferences</span>
              </h3>

              <div className="space-y-3">
                {(
                  [
                    {
                      key: 'taskAssignments',
                      label: 'Task Assignments & Updates',
                      desc: 'Receive alerts when tasks are assigned or completed.',
                    },
                    {
                      key: 'deadlineReminders',
                      label: 'Approaching & Overdue Deadlines',
                      desc: 'Stay notified ahead of critical task due dates.',
                    },
                    {
                      key: 'meetingAlerts',
                      label: 'Meeting Invitations & Schedule Changes',
                      desc: 'Get alerts for newly scheduled or updated sessions.',
                    },
                    {
                      key: 'approvalUpdates',
                      label: 'Account Approval Alerts',
                      desc: 'Notifications for team onboarding approvals.',
                    },
                    {
                      key: 'weeklyDigest',
                      label: 'Weekly Summary Digest',
                      desc: 'Receive a consolidated progress overview.',
                    },
                  ] as const
                ).map((item) => {
                  const checked = currentUser.notificationPrefs[item.key];
                  return (
                    <label
                      key={item.key}
                      className="flex items-start justify-between gap-4 p-3 rounded-xl bg-[#FAFAFD] border border-[#EAE8F3] cursor-pointer"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#21113F]">
                          {item.label}
                        </div>
                        <div className="text-xs text-[#6E6A85]">{item.desc}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          void updateNotificationPrefs({
                            ...currentUser.notificationPrefs,
                            [item.key]: e.target.checked,
                          })
                        }
                        className="mt-1 w-4 h-4 accent-[#4B19B8]"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#EAE8F3] flex items-center justify-end">
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
