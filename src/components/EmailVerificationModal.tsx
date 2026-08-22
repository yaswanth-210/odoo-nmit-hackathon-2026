import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  Mail,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Database,
  ArrowRight,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';

interface EmailVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetEmail?: string;
  onSuccess?: () => void;
}

export const EmailVerificationModal: React.FC<EmailVerificationModalProps> = ({
  isOpen,
  onClose,
  targetEmail,
  onSuccess,
}) => {
  const { user, refreshUser } = useAuth();
  const emailToVerify = targetEmail || user?.email || '';

  const [otpCode, setOtpCode] = useState('');
  const [step, setStep] = useState<'request' | 'verify' | 'success'>('request');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [dispatchedInfo, setDispatchedInfo] = useState<{
    expiresAt?: string;
    previewOtp?: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep('request');
      setOtpCode('');
      setErrorMsg(null);
      setSuccessMsg(null);
      setDispatchedInfo(null);
    }
  }, [isOpen, targetEmail]);

  if (!isOpen) return null;

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!emailToVerify) {
      setErrorMsg('No email address specified.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await api.sendVerificationOtp(emailToVerify, 'Account_Activation');
      setDispatchedInfo({
        expiresAt: res.expiresAt,
        previewOtp: res.previewOtp,
      });
      if (res.previewOtp) {
        setOtpCode(res.previewOtp); // auto-fill preview code for convenience
      }
      setStep('verify');
      setSuccessMsg(res.message);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to dispatch verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.length < 4) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await api.verifyEmailOtp(emailToVerify, otpCode);
      setStep('success');
      setSuccessMsg(res.message);
      if (refreshUser) await refreshUser();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setErrorMsg(err.message || 'Verification failed. Please check the code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      id="email-verification-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        id="email-verification-modal"
        className="w-full max-w-md bg-[#0f172a] border border-divider-strong/80 rounded-xl shadow-2xl overflow-hidden flex flex-col text-primary"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#141e33] border-b border-divider">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-950/80 border border-purple-800 flex items-center justify-center text-purple-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-secondary">Firebase Email Verification</h3>
              <p className="text-[10px] text-subtle">Database Collection: email_verifications</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-subtle hover:text-primary-strong rounded hover:bg-surface-raised transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Status Banners */}
          {errorMsg && (
            <div className="p-3 bg-rose-950/80 border border-rose-800 rounded-lg text-rose-300 flex items-start gap-2 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && step !== 'success' && (
            <div className="p-3 bg-emerald-950/80 border border-emerald-800 rounded-lg text-emerald-300 flex items-start gap-2 animate-in fade-in duration-150">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Step 1: Request OTP */}
          {step === 'request' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-surface border border-divider rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-muted font-medium">
                  <Mail className="w-4 h-4 text-purple-400" />
                  <span>Target Corporate Email</span>
                </div>
                <div className="px-3 py-2 bg-[#111827] border border-divider-strong/80 rounded font-mono text-primary text-xs">
                  {emailToVerify}
                </div>
                <p className="text-[11px] text-subtle leading-relaxed">
                  A secure 6-digit OTP token will be generated and stored in the Firebase <code className="text-purple-300 font-mono">email_verifications</code> collection with a 15-minute expiration timestamp.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-divider">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-2 bg-surface-raised hover:bg-surface-elevated text-muted rounded border border-divider-strong cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSendOtp()}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-primary-strong font-semibold rounded border border-purple-500 flex items-center gap-1.5 cursor-pointer transition shadow-xs disabled:opacity-50"
                >
                  {loading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  Generate & Send OTP
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Enter & Verify OTP */}
          {step === 'verify' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-3 bg-surface border border-purple-900/50 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-purple-300 font-semibold flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    Enter 6-Digit Verification Code
                  </span>
                  <span className="text-[10px] font-mono text-subtle">15m Expiry</span>
                </div>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={e => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6 digits"
                  className="w-full bg-[#111827] border border-divider-strong rounded px-3 py-2 text-center text-lg font-mono tracking-widest text-primary focus:outline-none focus:border-purple-500"
                />
                {dispatchedInfo?.previewOtp && (
                  <div className="text-[10px] text-purple-400 bg-purple-950/60 p-1.5 rounded border border-purple-800/60 flex items-center justify-between">
                    <span>Simulated Dispatch Token:</span>
                    <span className="font-mono font-bold text-primary-strong tracking-wider">{dispatchedInfo.previewOtp}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-divider">
                <button
                  type="button"
                  onClick={() => handleSendOtp()}
                  disabled={loading}
                  className="text-[11px] text-purple-400 hover:text-purple-300 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Resend OTP
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3 py-1.5 bg-surface-raised hover:bg-surface-elevated text-muted rounded border border-divider-strong cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading || otpCode.length < 4}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-primary-strong font-semibold rounded border border-emerald-500 flex items-center gap-1.5 cursor-pointer transition shadow-xs disabled:opacity-50"
                  >
                    {loading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    Verify & Confirm
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Step 3: Success State */}
          {step === 'success' && (
            <div className="py-4 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-950/90 border border-emerald-700 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-emerald-300">Email Verified in Firebase!</h4>
                <p className="text-[11px] text-subtle mt-1">
                  Status updated to <span className="text-emerald-400 font-semibold">Verified</span> in <code className="font-mono text-purple-300">email_verifications</code> and <code className="font-mono text-purple-300">user_credentials</code> databases.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full mt-3 py-2 bg-purple-600 hover:bg-purple-500 text-primary-strong font-semibold rounded border border-purple-500 cursor-pointer transition"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
