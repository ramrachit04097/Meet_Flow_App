import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { MeetFlowLogo } from '../common/MeetFlowLogo';

interface SignupScreenProps {
  onBackToLogin: (notice?: string) => void;
}

type SignupMode = 'CHOICE' | 'MANAGER' | 'EMPLOYEE' | 'EMPLOYEE_SUBMITTED';

export const SignupScreen: React.FC<SignupScreenProps> = ({ onBackToLogin }) => {
  const { registerManager, registerEmployee } = useMeetFlow();
  const [mode, setMode] = useState<SignupMode>('CHOICE');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const [mgrForm, setMgrForm] = useState({
    companyName: '',
    companyRegId: '',
    fullName: '',
    designation: '',
    companyEmail: '',
    personalEmail: '',
    userId: '',
    password: '',
    confirmPassword: '',
  });

  const [empForm, setEmpForm] = useState({
    fullName: '',
    employeeId: '',
    designation: '',
    companyName: '',
    companyEmail: '',
    personalEmail: '',
    userId: '',
    password: '',
    confirmPassword: '',
  });

  const handleManagerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (
      !mgrForm.companyName.trim() ||
      !mgrForm.fullName.trim() ||
      !mgrForm.designation.trim() ||
      !mgrForm.companyEmail.trim() ||
      !mgrForm.personalEmail.trim() ||
      !mgrForm.userId.trim() ||
      !mgrForm.password
    ) {
      setError('Please complete all required fields.');
      return;
    }
    if (mgrForm.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mgrForm.password !== mgrForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await registerManager(mgrForm);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Could not create manager account.');
      return;
    }
    onBackToLogin(
      `Manager account created for ${mgrForm.companyName}. You can now sign in with User ID "${mgrForm.userId.trim()}".`
    );
  };

  const handleEmployeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (
      !empForm.fullName.trim() ||
      !empForm.employeeId.trim() ||
      !empForm.designation.trim() ||
      !empForm.companyName.trim() ||
      !empForm.companyEmail.trim() ||
      !empForm.personalEmail.trim() ||
      !empForm.userId.trim() ||
      !empForm.password
    ) {
      setError('Please complete all required fields.');
      return;
    }
    if (empForm.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (empForm.password !== empForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await registerEmployee(empForm);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Could not submit employee registration.');
      return;
    }
    setMode('EMPLOYEE_SUBMITTED');
  };

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden bg-gradient-to-br from-[#190C33] via-[#241247] to-[#1A0D38] flex items-center justify-center p-3 sm:p-6">
      <div
        className="pointer-events-none fixed -top-32 -left-24 w-[420px] h-[420px] rounded-full opacity-25 blur-[120px]"
        style={{ background: 'radial-gradient(circle, #20C55E 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none fixed -bottom-32 -right-24 w-[480px] h-[480px] rounded-full opacity-35 blur-[130px]"
        style={{ background: 'radial-gradient(circle, #6334D5 0%, transparent 70%)' }}
      />

      <div className="relative z-10 w-full max-w-[880px] rounded-[24px] bg-[#33256B]/90 border border-white/10 shadow-[0_24px_70px_rgba(10,4,28,0.65)] p-3 sm:p-5">
        <div className="flex items-center justify-between gap-3 px-2 pb-4 pt-1 text-white">
          <MeetFlowLogo size="md" />
          <button
            type="button"
            onClick={() => onBackToLogin()}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-indigo-100 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Login</span>
          </button>
        </div>

        <div className="bg-white rounded-[18px] sm:rounded-[20px] p-5 sm:p-7 lg:p-8 shadow-[0_12px_36px_rgba(17,8,45,0.22)]">
          {mode === 'CHOICE' && (
            <div>
              <div className="text-center max-w-xl mx-auto">
                <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-[#21113F]">
                  Create your MeetFlow account
                </h1>
              </div>

              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('MANAGER');
                    setError(null);
                  }}
                  className="text-left p-6 rounded-[20px] border border-[#EAE8F3] hover:border-[#4B19B8] bg-[#FAFAFD] hover:bg-[#F7F4FF] transition-all group cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#F2ECFF] text-[#4B19B8] flex items-center justify-center mb-4 group-hover:bg-[#4B19B8] group-hover:text-white transition-colors">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#21113F]">
                    Register as Manager
                  </h2>
                  <span className="inline-block mt-4 text-sm font-semibold text-[#4B19B8]">
                    Continue as Manager →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('EMPLOYEE');
                    setError(null);
                  }}
                  className="text-left p-6 rounded-[20px] border border-[#EAE8F3] hover:border-[#20C55E] bg-[#FAFAFD] hover:bg-[#F3FCF6] transition-all group cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#E9F9EF] text-[#15803D] flex items-center justify-center mb-4 group-hover:bg-[#20C55E] group-hover:text-white transition-colors">
                    <UserPlus className="w-6 h-6" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#21113F]">
                    Register as Employee
                  </h2>
                  <span className="inline-block mt-4 text-sm font-semibold text-[#15803D]">
                    Continue as Employee →
                  </span>
                </button>
              </div>
            </div>
          )}

          {mode === 'MANAGER' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#EAE8F3]">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#21113F]">
                    Manager Registration
                  </h1>
                  <p className="text-sm text-[#6E6A85] mt-0.5">
                    Create your organization and manager control account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('CHOICE')}
                  className="text-sm font-medium text-[#4B19B8] hover:underline"
                >
                  Change Role
                </button>
              </div>

              <form onSubmit={handleManagerSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Company Name *
                    </label>
                    <input
                      type="text"
                      value={mgrForm.companyName}
                      onChange={(e) => setMgrForm({ ...mgrForm, companyName: e.target.value })}
                      placeholder="e.g. Acme Operations Inc."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Company Registration / ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={mgrForm.companyRegId}
                      onChange={(e) => setMgrForm({ ...mgrForm, companyRegId: e.target.value })}
                      placeholder="Company registration number"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Manager Full Name *
                    </label>
                    <input
                      type="text"
                      value={mgrForm.fullName}
                      onChange={(e) => setMgrForm({ ...mgrForm, fullName: e.target.value })}
                      placeholder="Full legal name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Designation *
                    </label>
                    <input
                      type="text"
                      value={mgrForm.designation}
                      onChange={(e) => setMgrForm({ ...mgrForm, designation: e.target.value })}
                      placeholder="e.g. Director of Engineering"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Company Email *
                    </label>
                    <input
                      type="email"
                      value={mgrForm.companyEmail}
                      onChange={(e) => setMgrForm({ ...mgrForm, companyEmail: e.target.value })}
                      placeholder="name@company.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Personal Email *
                    </label>
                    <input
                      type="email"
                      value={mgrForm.personalEmail}
                      onChange={(e) => setMgrForm({ ...mgrForm, personalEmail: e.target.value })}
                      placeholder="name@personal.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      User ID *
                    </label>
                    <input
                      type="text"
                      value={mgrForm.userId}
                      onChange={(e) => setMgrForm({ ...mgrForm, userId: e.target.value })}
                      placeholder="Choose a unique User ID"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:col-span-2">
                    <div>
                      <label className="block text-sm font-medium text-[#21113F] mb-1">
                        Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showPass ? 'text' : 'password'}
                          value={mgrForm.password}
                          onChange={(e) => setMgrForm({ ...mgrForm, password: e.target.value })}
                          placeholder="Min. 6 characters"
                          className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((s) => !s)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E6A85]"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#21113F] mb-1">
                        Confirm Password *
                      </label>
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={mgrForm.confirmPassword}
                        onChange={(e) =>
                          setMgrForm({ ...mgrForm, confirmPassword: e.target.value })
                        }
                        placeholder="Re-enter password"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                      />
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => onBackToLogin()}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-medium text-[#6E6A85] hover:bg-[#F4F3F9] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] disabled:opacity-60 text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
                  >
                    {submitting ? 'Creating Account...' : 'Create Manager Account'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {mode === 'EMPLOYEE' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#EAE8F3]">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#21113F]">
                    Employee Registration
                  </h1>
                  <p className="text-sm text-[#6E6A85] mt-0.5">
                    Submit your profile for manager approval.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('CHOICE')}
                  className="text-sm font-medium text-[#4B19B8] hover:underline"
                >
                  Change Role
                </button>
              </div>

              <form onSubmit={handleEmployeeSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Employee Full Name *
                    </label>
                    <input
                      type="text"
                      value={empForm.fullName}
                      onChange={(e) => setEmpForm({ ...empForm, fullName: e.target.value })}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Employee ID *
                    </label>
                    <input
                      type="text"
                      value={empForm.employeeId}
                      onChange={(e) => setEmpForm({ ...empForm, employeeId: e.target.value })}
                      placeholder="e.g. EMP-101"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Designation *
                    </label>
                    <input
                      type="text"
                      value={empForm.designation}
                      onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })}
                      placeholder="e.g. Product Analyst"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Company Name *
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-[#6E6A85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={empForm.companyName}
                        onChange={(e) => setEmpForm({ ...empForm, companyName: e.target.value })}
                        placeholder="Exact registered company name"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Company Email *
                    </label>
                    <input
                      type="email"
                      value={empForm.companyEmail}
                      onChange={(e) => setEmpForm({ ...empForm, companyEmail: e.target.value })}
                      placeholder="name@company.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      Personal Email *
                    </label>
                    <input
                      type="email"
                      value={empForm.personalEmail}
                      onChange={(e) => setEmpForm({ ...empForm, personalEmail: e.target.value })}
                      placeholder="name@mail.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#21113F] mb-1">
                      User ID *
                    </label>
                    <input
                      type="text"
                      value={empForm.userId}
                      onChange={(e) => setEmpForm({ ...empForm, userId: e.target.value })}
                      placeholder="Choose a unique User ID"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:col-span-2">
                    <div>
                      <label className="block text-sm font-medium text-[#21113F] mb-1">
                        Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showPass ? 'text' : 'password'}
                          value={empForm.password}
                          onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })}
                          placeholder="Min. 6 characters"
                          className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((s) => !s)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E6A85]"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#21113F] mb-1">
                        Confirm Password *
                      </label>
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={empForm.confirmPassword}
                        onChange={(e) =>
                          setEmpForm({ ...empForm, confirmPassword: e.target.value })
                        }
                        placeholder="Re-enter password"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DEDAEF] text-sm focus:outline-none focus:border-[#4B19B8]"
                      />
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => onBackToLogin()}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-medium text-[#6E6A85] hover:bg-[#F4F3F9] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] disabled:opacity-60 text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
                  >
                    {submitting ? 'Submitting...' : 'Submit Registration'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {mode === 'EMPLOYEE_SUBMITTED' && (
            <div className="py-10 text-center max-w-md mx-auto">
              <div className="w-16 h-16 rounded-full bg-[#E9F9EF] text-[#20C55E] flex items-center justify-center mx-auto mb-5">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#21113F]">
                Registration Submitted
              </h2>
              <p className="mt-3 text-sm text-[#4D4766] leading-relaxed">
                Your registration has been submitted. Please wait for your manager to approve your account.
              </p>
              <p className="mt-2 text-xs text-[#6E6A85]">
                Account status: PENDING · Company: {empForm.companyName}
              </p>
              <button
                type="button"
                onClick={() => onBackToLogin()}
                className="mt-7 px-6 py-2.5 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
              >
                Return to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
