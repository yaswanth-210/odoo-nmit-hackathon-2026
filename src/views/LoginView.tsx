import React, { useState, useEffect } from 'react';
import { Layers, Eye, EyeOff, Lock, Mail, ArrowRight, CheckCircle2, AlertTriangle, KeyRound, UserPlus, Database, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { DatabaseManagementModal } from '../components/DatabaseManagementModal.tsx';
import { EmailVerificationModal } from '../components/EmailVerificationModal.tsx';

interface LoginViewProps {
  onSwitchToRegister: () => void;
  initialEmail?: string;
  initialSuccessMessage?: string;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onSwitchToRegister,
  initialEmail = '',
  initialSuccessMessage = '',
}) => {
  const { login } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(initialSuccessMessage || null);
  const [showDbModal, setShowDbModal] = useState(false);
  const [showVerifModal, setShowVerifModal] = useState(false);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
    if (initialSuccessMessage) {
      setSuccessMessage(initialSuccessMessage);
    }
  }, [initialEmail, initialSuccessMessage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide both corporate email and password.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.endsWith('@dayflow.com')) {
      setError('Corporate Login Policy: Only official company email addresses (@dayflow.com) are permitted to sign in. Personal email domains are restricted.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await login(cleanEmail, password);
    } catch (err: any) {
      setError(err.message || 'Failed to authenticate. Please verify your corporate email and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] flex flex-col justify-center items-center p-4 selection:bg-purple-900 selection:text-purple-200">
      {/* Background subtle grid styling */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-20 pointer-events-none" />

      <div className="relative w-full max-w-md bg-[#0f172a] border border-slate-800 rounded-lg shadow-2xl p-6 sm:p-8 z-10">
        {/* Brand header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-700 to-indigo-600 flex items-center justify-center text-white mb-3 shadow-lg shadow-purple-900/30">
            <Layers className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
            DAYFLOW <span className="text-xs px-2 py-0.5 rounded bg-purple-950/80 border border-purple-800 text-purple-300 font-mono">HRMS</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">Enterprise Workforce & Payroll Management Portal</p>
        </div>

        {/* Master Admin Credentials Information Card */}
        <div id="admin-credentials-banner" className="mb-4 p-3.5 bg-gradient-to-br from-[#131b2e] to-[#101726] border border-purple-800/40 rounded-lg shadow-inner">
          <div className="flex items-center gap-2 mb-2 text-purple-300 text-xs font-semibold">
            <KeyRound className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            <span>Master Administrator Credentials</span>
          </div>
          <div className="space-y-1.5 font-mono text-[11px] bg-black/40 p-2.5 rounded border border-slate-800">
            <div className="flex justify-between items-center text-slate-300">
              <span className="text-slate-400">Email:</span>
              <span className="text-purple-300 font-semibold selection:bg-purple-700">admin@dayflow.com</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span className="text-slate-400">Password:</span>
              <span className="text-purple-300 font-semibold selection:bg-purple-700">Admin@Dayflow2026</span>
            </div>
          </div>
        </div>

        {/* Success Message Alert */}
        {successMessage && (
          <div
            id="login-success-alert"
            className="mb-4 p-3 bg-emerald-950/90 border border-emerald-800 rounded text-xs text-emerald-200 flex items-start gap-2.5 leading-relaxed"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block text-emerald-300">Credentials Ready</span>
              {successMessage}
            </div>
          </div>
        )}

        {/* Error Message Alert */}
        {error && (
          <div
            id="login-error-alert"
            className="mb-4 p-3 bg-rose-950/90 border border-rose-800/90 rounded text-xs text-rose-200 flex items-start gap-2 leading-relaxed"
          >
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block text-rose-300">Authentication Notice</span>
              {error}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-300" htmlFor="login-email">
                Corporate Email Address
              </label>
              <span className="text-[10px] text-purple-400 font-mono">@dayflow.com</span>
            </div>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="e.g. admin@dayflow.com or your company email"
                className="w-full bg-[#111827] border border-slate-700/80 rounded px-3 py-2 pl-9 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500 transition font-mono"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-300" htmlFor="login-password">
                Password
              </label>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-[#111827] border border-slate-700/80 rounded px-3 py-2 pl-9 pr-9 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 cursor-pointer"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            id="btn-submit-login"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-white font-semibold text-xs rounded border border-purple-500/80 shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer mt-2"
          >
            {loading ? (
              <span className="inline-block animate-spin mr-1">◌</span>
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
            {loading ? 'Authenticating Credentials...' : 'Sign In to Workspace'}
          </button>
        </form>

        {/* First-time Onboarding Callout */}
        <div className="mt-5 pt-3.5 border-t border-slate-800 space-y-3">
          <div className="p-3 bg-purple-950/20 border border-purple-900/40 rounded-lg flex items-center justify-between gap-3">
            <div className="text-left">
              <div className="text-[11px] font-semibold text-purple-300 flex items-center gap-1">
                <UserPlus className="w-3.5 h-3.5 text-purple-400" />
                <span>New HR or Employee?</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Set up your password with your company email
              </p>
            </div>
            <button
              id="btn-goto-register"
              onClick={onSwitchToRegister}
              className="px-3 py-1.5 bg-purple-900/60 hover:bg-purple-800 text-purple-200 text-[11px] font-medium rounded border border-purple-700 transition cursor-pointer shrink-0"
            >
              Set Password
            </button>
          </div>

          {/* Firebase Database Status Bar */}
          <div className="flex items-center justify-between px-3 py-2 bg-[#090d18] border border-slate-800/90 rounded-lg text-[11px]">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Firebase Dual-Database: <strong className="text-purple-300">Connected</strong></span>
            </div>
            <button
              type="button"
              onClick={() => setShowDbModal(true)}
              className="text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 cursor-pointer transition text-[10px]"
            >
              <Database className="w-3 h-3" />
              Inspect DBs
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <DatabaseManagementModal
        isOpen={showDbModal}
        onClose={() => setShowDbModal(false)}
      />
      <EmailVerificationModal
        isOpen={showVerifModal}
        onClose={() => setShowVerifModal(false)}
        targetEmail={email}
      />
    </div>
  );
};
