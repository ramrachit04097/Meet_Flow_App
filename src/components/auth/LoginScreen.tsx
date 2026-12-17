import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { UserRole } from '../../types';
import { MeetFlowLogo } from '../common/MeetFlowLogo';
import { Modal } from '../common/Modal';

interface LoginScreenProps {
  onGoSignup: () => void;
  noticeMessage?: string | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onGoSignup,
  noticeMessage,
}) => {
  const { login } = useMeetFlow();
  const [role, setRole] = useState<UserRole>('MANAGER');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!userId.trim() || !password) {
      setError('Please enter both your User ID and password.');
      return;
    }
    setSubmitting(true);
    const res = await login(userId, password, role);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Unable to sign in.');
    }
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

      <div className="relative z-10 w-full max-w-[960px] rounded-[24px] bg-[#33256B]/90 border border-white/10 shadow-[0_24px_70px_rgba(10,4,28,0.65)] p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Left Royal Purple Brand Column */}
        <div className="lg:col-span-5 rounded-[18px] sm:rounded-[20px] bg-gradient-to-b from-[#4B19B8] to-[#321288] p-5 sm:p-7 lg:p-8 text-white flex flex-col justify-between shadow-lg">
          <div>
            <MeetFlowLogo size="md" />
            <div className="mt-4 lg:mt-10">
              <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight tracking-tight text-balance">
                Welcome to MeetFlow
              </h1>
            </div>
          </div>
          <div className="hidden lg:block" />
        </div>

        {/* Right Pure White Login Card */}
        <div className="lg:col-span-7 bg-white rounded-[18px] sm:rounded-[20px] p-5 sm:p-7 lg:p-8 shadow-[0_12px_36px_rgba(17,8,45,0.22)] flex flex-col justify-between">
          <div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#21113F]">
                Sign in to your workspace
              </h2>
            </div>

            {noticeMessage && (
              <div className="mt-5 p-3.5 rounded-xl bg-[#E9F9EF] border border-[#C6F0D6] text-[#15803D] text-sm flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#20C55E] shrink-0 mt-0.5" />
                <span>{noticeMessage}</span>
              </div>
            )}

            {/* Role Selector */}
            <div className="mt-6">
              <label className="block text-xs font-semibold text-[#6E6A85] mb-2">
                Select Workspace Role
              </label>
              <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#F4F2FA] rounded-xl border border-[#EAE8F3]">
                <button
                  type="button"
                  onClick={() => {
                    setRole('MANAGER');
                    setError(null);
                  }}
                  className={`py-2.5 px-4 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    role === 'MANAGER'
                      ? 'bg-[#4B19B8] text-white shadow-sm'
                      : 'text-[#6E6A85] hover:text-[#21113F]'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Manager</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRole('EMPLOYEE');
                    setError(null);
                  }}
                  className={`py-2.5 px-4 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    role === 'EMPLOYEE'
                      ? 'bg-[#4B19B8] text-white shadow-sm'
                      : 'text-[#6E6A85] hover:text-[#21113F]'
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Employee</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="login-userid"
                  className="block text-sm font-medium text-[#21113F] mb-1.5"
                >
                  User ID
                </label>
                <input
                  id="login-userid"
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Enter your User ID"
                  autoComplete="username"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#DEDAEF] bg-[#FAFAFD] text-[#21113F] placeholder-[#9B96B0] text-sm focus:outline-none focus:ring-2 focus:ring-[#6334D5]/30 focus:border-[#4B19B8] transition"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-[#21113F] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full px-4 py-2.5 pr-11 rounded-xl border border-[#DEDAEF] bg-[#FAFAFD] text-[#21113F] placeholder-[#9B96B0] text-sm focus:outline-none focus:ring-2 focus:ring-[#6334D5]/30 focus:border-[#4B19B8] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E6A85] hover:text-[#21113F] p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end text-sm pt-1">
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-[#4B19B8] hover:text-[#6334D5] font-medium transition-colors cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-5 rounded-xl bg-[#4B19B8] hover:bg-[#5B25D1] disabled:opacity-60 text-white font-semibold text-sm shadow-[0_8px_20px_rgba(75,25,184,0.28)] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Signing in...'
                    : `Login as ${role === 'MANAGER' ? 'Manager' : 'Employee'}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-[#EAE8F3] text-center text-sm text-[#6E6A85]">
            New to MeetFlow?{' '}
            <button
              type="button"
              onClick={onGoSignup}
              className="text-[#4B19B8] hover:text-[#6334D5] font-semibold transition-colors cursor-pointer"
            >
              Sign Up
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password Recovery"
        subtitle="Account credential assistance"
        maxWidth="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4D4766] leading-relaxed">
            Contact your company manager or workspace administrator to reset your credentials, or update your password anytime from Account Settings after signing in.
          </p>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#4B19B8] text-white hover:bg-[#5B25D1] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
