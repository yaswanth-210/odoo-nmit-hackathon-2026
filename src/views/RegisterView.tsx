import React, { useState } from 'react';
import { Layers, Lock, Mail, User, ArrowLeft, CheckCircle2, ShieldCheck, AlertTriangle, Building2, BadgeCheck, KeyRound, Eye, EyeOff } from 'lucide-react';
import { api } from '../services/api.ts';
import { UserRole } from '../types.ts';

interface RegisterViewProps {
  onSwitchToLogin: (email?: string, successMessage?: string) => void;
}

interface VerifiedUserInfo {
  email: string;
  name: string;
  employeeId: string;
  role: UserRole;
  department: string;
  designation: string;
  hasPasswordSet: boolean;
}

export const RegisterView: React.FC<RegisterViewProps> = ({ onSwitchToLogin }) => {
  const [email, setEmail] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedUser, setVerifiedUser] = useState<VerifiedUserInfo | null>(null);
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Step 1: Verify company email against Admin/HR provisioned list
  const handleVerifyEmail = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email) {
      setError('Please enter your corporate company email address.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.endsWith('@dayflow.com')) {
      setError('Corporate Email Policy: Only official company email addresses (@dayflow.com) provided by Admin/HR can be onboarded.');
      return;
    }

    setError(null);
    setSuccess(null);
    setIsVerifying(true);

    try {
      const res = await api.verifyOnboardingEmail(cleanEmail);
      setVerifiedUser(res);
      setError(null);
    } catch (err: any) {
      setVerifiedUser(null);
      setError(err.message || `The email "${cleanEmail}" is not found in the administrator's provisioned list.`);
    } finally {
      setIsVerifying(false);
    }
  };

  // Step 2: Set corporate password
  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedUser) {
      setError('Please verify your corporate email first.');
      return;
    }

    if (!password || !confirmPassword) {
      setError('Please enter both password and confirmation.');
      return;
    }

    if (password.length < 5) {
      setError('Password must be at least 5 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify and re-type.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await api.setupPassword({
        email: verifiedUser.email,
        password,
        confirmPassword,
      });

      setSuccess(`Password configured successfully for ${verifiedUser.name}! Redirecting to Sign In...`);

      setTimeout(() => {
        onSwitchToLogin(
          verifiedUser.email,
          `Password configured successfully for ${verifiedUser.name}! Please sign in with your corporate credentials.`
        );
      }, 1200);
    } catch (err: any) {
      setError(err.message || 'Failed to configure password. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4 selection:bg-purple-900 selection:text-purple-200">
      {/* Subtle background decoration */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-20 pointer-events-none" />

      <div className="relative w-full max-w-lg bg-[#0f172a] border border-divider rounded-lg shadow-2xl p-6 sm:p-8 z-10">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            id="btn-back-to-login"
            onClick={() => onSwitchToLogin()}
            className="p-1.5 rounded border border-divider text-subtle hover:text-primary-strong hover:bg-surface-raised transition cursor-pointer"
            title="Return to Login"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-primary-strong flex items-center gap-2">
              <span>Employee & HR Onboarding</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950/80 border border-purple-800 text-purple-300">
                Setup Credentials
              </span>
            </h1>
            <p className="text-xs text-subtle">
              Set your corporate password using the email provided by your Administrator or HR
            </p>
          </div>
        </div>

        {/* Success Alert */}
        {success && (
          <div
            id="onboarding-success-alert"
            className="mb-4 p-3 bg-emerald-950/90 border border-emerald-800 rounded text-xs text-emerald-200 flex items-center gap-2.5 animate-pulse"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-medium">{success}</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div
            id="onboarding-error-alert"
            className="mb-4 p-3 bg-rose-950/90 border border-rose-800 rounded text-xs text-rose-200 flex items-start gap-2.5 leading-relaxed"
          >
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block text-rose-300">Verification Failed</span>
              {error}
            </div>
          </div>
        )}

        {/* STEP 1: Enter & Verify Company Email */}
        <div className="space-y-4">
          <div className="p-3.5 bg-background/60 border border-divider rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-secondary flex items-center gap-1.5" htmlFor="onboard-email">
                <Mail className="w-3.5 h-3.5 text-purple-400" />
                Step 1: Provided Corporate Email
              </label>
              <span className="text-[10px] text-purple-400 font-mono">@dayflow.com</span>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  id="onboard-email"
                  type="email"
                  required
                  disabled={isVerifying || !!verifiedUser}
                  value={email}
                  onChange={e => {
                    setEmail(e.target.value);
                    if (verifiedUser) setVerifiedUser(null);
                  }}
                  placeholder="e.g. priya.sharma@dayflow.com"
                  className="w-full bg-[#111827] border border-divider-strong/80 rounded px-3 py-2 text-xs text-primary placeholder-slate-500 font-mono focus:outline-none focus:border-purple-500 disabled:opacity-70"
                />
              </div>
              {!verifiedUser ? (
                <button
                  type="button"
                  id="btn-verify-email"
                  onClick={() => handleVerifyEmail()}
                  disabled={isVerifying || !email.trim()}
                  className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-900/50 disabled:text-slate-500 text-primary-strong font-medium text-xs rounded border border-purple-500/80 shadow transition cursor-pointer shrink-0"
                >
                  {isVerifying ? 'Verifying...' : 'Verify Email'}
                </button>
              ) : (
                <button
                  type="button"
                  id="btn-change-email"
                  onClick={() => {
                    setVerifiedUser(null);
                    setPassword('');
                    setConfirmPassword('');
                  }}
                  className="px-3 py-2 bg-surface-raised hover:bg-surface-elevated text-muted text-xs rounded border border-divider-strong transition cursor-pointer shrink-0"
                >
                  Change
                </button>
              )}
            </div>
            <p className="text-[11px] text-subtle mt-1.5">
              Enter the exact company email assigned to you when your account was created by Admin or HR.
            </p>
          </div>

          {/* VERIFIED USER BADGE */}
          {verifiedUser && (
            <div id="verified-identity-card" className="p-3.5 bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-slate-900 border border-purple-800/60 rounded-lg space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-purple-900/40">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <BadgeCheck className="w-4 h-4 text-emerald-400" />
                  <span>Approved Corporate Account Found</span>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                  verifiedUser.role === 'ADMIN'
                    ? 'bg-rose-950/80 border-rose-800 text-rose-300'
                    : verifiedUser.role === 'HR'
                    ? 'bg-blue-950/80 border-blue-800 text-blue-300'
                    : 'bg-emerald-950/80 border-emerald-800 text-emerald-300'
                }`}>
                  {verifiedUser.role === 'ADMIN' ? 'Admin Dir' : verifiedUser.role === 'HR' ? 'HR Specialist' : 'Staff Member'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-subtle block">Full Name:</span>
                  <span className="text-primary font-medium">{verifiedUser.name}</span>
                </div>
                <div>
                  <span className="text-[10px] text-subtle block">Employee ID:</span>
                  <span className="text-purple-300 font-mono font-medium">{verifiedUser.employeeId}</span>
                </div>
                <div>
                  <span className="text-[10px] text-subtle block">Department:</span>
                  <span className="text-secondary">{verifiedUser.department}</span>
                </div>
                <div>
                  <span className="text-[10px] text-subtle block">Designation:</span>
                  <span className="text-secondary">{verifiedUser.designation}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PASSWORD CREATION FORM */}
          {verifiedUser && (
            <form onSubmit={handleSetPassword} className="space-y-3.5 pt-1 border-t border-divider">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-secondary">
                <KeyRound className="w-3.5 h-3.5 text-purple-400" />
                <span>Step 2: Create Your New Password</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1" htmlFor="new-onboard-password">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    id="new-onboard-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter at least 5 characters"
                    className="w-full bg-[#111827] border border-divider-strong/80 rounded px-3 py-2 pl-8 pr-9 text-xs text-primary placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-muted cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1" htmlFor="confirm-onboard-password">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    id="confirm-onboard-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Re-type your password"
                    className="w-full bg-[#111827] border border-divider-strong/80 rounded px-3 py-2 pl-8 pr-9 text-xs text-primary placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-muted cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="p-2.5 bg-background/60 border border-divider rounded text-[11px] text-subtle">
                <span className="text-purple-300 font-medium">Security Policy:</span> Once set, your password will be required alongside your company email to sign into Dayflow HRMS.
              </div>

              <button
                type="submit"
                id="btn-submit-set-password"
                disabled={loading || !!success}
                className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-primary-strong font-semibold text-xs rounded border border-purple-500/80 shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer mt-2"
              >
                {loading ? (
                  <span className="inline-block animate-spin mr-1">◌</span>
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                {loading ? 'Saving Corporate Password...' : 'Save Password & Proceed to Sign In'}
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="mt-5 pt-3.5 border-t border-divider text-center text-xs text-subtle flex items-center justify-between">
          <span className="text-[11px] text-slate-500">Already configured your password?</span>
          <button
            id="btn-switch-login-footer"
            onClick={() => onSwitchToLogin()}
            className="text-purple-400 hover:text-purple-300 font-medium cursor-pointer underline text-[11px]"
          >
            Sign In Directly
          </button>
        </div>
      </div>
    </div>
  );
};
