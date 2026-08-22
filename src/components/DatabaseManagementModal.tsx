import React, { useState, useEffect } from 'react';
import {
  X,
  Database,
  ShieldCheck,
  KeyRound,
  Mail,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Clock,
  Send,
  Sparkles,
  Search,
  ExternalLink,
  Layers,
  Lock,
  UserCheck,
  CloudUpload,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { syncAllToFirestore } from '../services/firebase.ts';
import {
  FirebaseDatabaseStatus,
  UserCredentialRecord,
  EmailVerificationRecord,
} from '../types.ts';

interface DatabaseManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DatabaseManagementModal: React.FC<DatabaseManagementModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'credentials' | 'verifications' | 'tester'>('credentials');
  const [status, setStatus] = useState<FirebaseDatabaseStatus | null>(null);
  const [credentials, setCredentials] = useState<UserCredentialRecord[]>([]);
  const [verifications, setVerifications] = useState<EmailVerificationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncingFirestore, setSyncingFirestore] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Tester state
  const [testEmail, setTestEmail] = useState('admin@dayflow.com');
  const [testOtp, setTestOtp] = useState('');
  const [testResult, setTestResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [testLoading, setTestLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statusRes, credsRes, verifsRes] = await Promise.all([
        api.getDatabaseStatus(),
        api.getUserCredentials().catch(() => []),
        api.getEmailVerifications().catch(() => []),
      ]);
      setStatus(statusRes);
      setCredentials(credsRes);
      setVerifications(verifsRes);
    } catch (err) {
      console.warn('Failed to load database status:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSyncToFirestore = async () => {
    setSyncingFirestore(true);
    setSyncMessage(null);
    try {
      const res = await syncAllToFirestore();
      if (res.success) {
        setSyncMessage(`All collections populated! Refresh Firestore Console to view them.`);
        await fetchData();
      } else {
        setSyncMessage(`Sync status: ${res.message}`);
      }
    } catch (e: any) {
      setSyncMessage(`Sync error: ${e.message}`);
    } finally {
      setSyncingFirestore(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestSendOtp = async () => {
    if (!testEmail) return;
    setTestLoading(true);
    setTestResult(null);
    try {
      const res = await api.sendVerificationOtp(testEmail, 'Account_Activation');
      if (res.previewOtp) {
        setTestOtp(res.previewOtp);
      }
      setTestResult({
        type: 'success',
        message: `OTP token generated and stored in email_verifications: ${res.previewOtp || 'Dispatched'}. Valid for 15 minutes.`,
      });
      await fetchData();
    } catch (err: any) {
      setTestResult({
        type: 'error',
        message: err.message || 'Failed to dispatch verification code.',
      });
    } finally {
      setTestLoading(false);
    }
  };

  const handleTestVerifyOtp = async () => {
    if (!testEmail || !testOtp) return;
    setTestLoading(true);
    setTestResult(null);
    try {
      const res = await api.verifyEmailOtp(testEmail, testOtp);
      setTestResult({
        type: 'success',
        message: res.message || 'Email successfully verified in database!',
      });
      await fetchData();
    } catch (err: any) {
      setTestResult({
        type: 'error',
        message: err.message || 'Verification failed. Please check OTP code.',
      });
    } finally {
      setTestLoading(false);
    }
  };

  const filteredCredentials = credentials.filter(
    c =>
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.employeeId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredVerifications = verifications.filter(
    v =>
      v.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.otpCode.includes(searchTerm) ||
      v.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div
      id="database-management-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        id="database-management-modal"
        className="w-full max-w-5xl max-h-[90vh] bg-[#0c1220] border border-divider-strong/90 rounded-xl shadow-2xl overflow-hidden flex flex-col text-primary"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#111827] border-b border-divider">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-950/80 border border-purple-800 flex items-center justify-center text-purple-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-primary">Firebase Firestore Dual-Database Architecture</h3>
                <span className="flex items-center gap-1 text-[10px] font-semibold bg-emerald-950/90 text-emerald-300 px-2 py-0.5 rounded border border-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Connected
                </span>
              </div>
              <p className="text-xs text-subtle mt-0.5">
                Project: <code className="text-purple-300 font-mono">{status?.projectId || 'named-tube-470205-s4'}</code> • DB: <code className="text-purple-300 font-mono">{status?.databaseId || 'Firestore Primary'}</code>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSyncToFirestore}
              disabled={syncingFirestore}
              className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-primary-strong text-xs font-semibold rounded border border-purple-500/50 flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50 shadow-sm"
              title="Push all initial collections and documents directly to Firebase Firestore"
            >
              <CloudUpload className={`w-3.5 h-3.5 ${syncingFirestore ? 'animate-bounce' : ''}`} />
              {syncingFirestore ? 'Pushing to Firestore...' : 'Push / Sync to Firestore'}
            </button>
            <button
              onClick={fetchData}
              disabled={loading}
              className="px-3 py-1.5 bg-[#1e293b] hover:bg-surface-elevated text-muted text-xs font-semibold rounded border border-divider-strong flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-subtle hover:text-primary-strong rounded hover:bg-surface-raised transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sync notification message */}
        {syncMessage && (
          <div className="px-6 py-2.5 bg-purple-950/80 border-b border-purple-800 flex items-center justify-between text-xs text-purple-200 animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{syncMessage}</span>
            </div>
            <button
              onClick={() => setSyncMessage(null)}
              className="text-purple-300 hover:text-primary-strong font-semibold cursor-pointer text-xs"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Database Overview Cards */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#0a0f1d] border-b border-divider">
          {/* Card 1: User Credentials Database */}
          <div
            onClick={() => setActiveTab('credentials')}
            className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
              activeTab === 'credentials'
                ? 'bg-purple-950/40 border-purple-600/80 shadow-md ring-1 ring-purple-500/50'
                : 'bg-[#111726] border-divider hover:border-divider-strong'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-purple-300 uppercase tracking-wider">
                  <KeyRound className="w-4 h-4 text-purple-400" />
                  Database 1: Login Credentials
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                  user_credentials
                </span>
              </div>
              <p className="text-xs text-subtle mt-1">
                Stores authentication profiles, hashed passwords, roles, status, and linked employee IDs.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-300/80 dark:border-divider/80 flex items-center justify-between text-xs">
              <span className="text-subtle">Total Auth Records:</span>
              <span className="font-bold text-primary font-mono text-sm">{credentials.length}</span>
            </div>
          </div>

          {/* Card 2: Email Verifications Database */}
          <div
            onClick={() => setActiveTab('verifications')}
            className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
              activeTab === 'verifications'
                ? 'bg-blue-950/40 border-blue-600/80 shadow-md ring-1 ring-blue-500/50'
                : 'bg-[#111726] border-divider hover:border-divider-strong'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-300 uppercase tracking-wider">
                  <Mail className="w-4 h-4 text-blue-400" />
                  Database 2: Email Verifications & OTP
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">
                  email_verifications
                </span>
              </div>
              <p className="text-xs text-subtle mt-1">
                Stores OTP tokens, 15m expiration lifecycles, verification attempts, and audit trails.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-300/80 dark:border-divider/80 flex items-center justify-between text-xs">
              <span className="text-subtle">Total OTP Verifications:</span>
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="text-amber-400 font-semibold">
                  {verifications.filter(v => v.status === 'Pending').length} Pending
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-emerald-400 font-semibold">
                  {verifications.filter(v => v.status === 'Verified').length} Verified
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Selection & Filter */}
        <div className="px-6 py-3 bg-[#0d1424] border-b border-divider flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('credentials')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'credentials'
                  ? 'bg-purple-600 text-primary-strong shadow-xs'
                  : 'text-subtle hover:text-secondary hover:bg-surface-raised'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Credentials Database ({credentials.length})
            </button>
            <button
              onClick={() => setActiveTab('verifications')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'verifications'
                  ? 'bg-blue-600 text-primary-strong shadow-xs'
                  : 'text-subtle hover:text-secondary hover:bg-surface-raised'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Email Verifications ({verifications.length})
            </button>
            <button
              onClick={() => setActiveTab('tester')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'tester'
                  ? 'bg-emerald-600 text-primary-strong shadow-xs'
                  : 'text-subtle hover:text-secondary hover:bg-surface-raised'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Live OTP Tester
            </button>
          </div>

          {activeTab !== 'tester' && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-subtle" />
              <input
                type="text"
                placeholder="Search database..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-[#111827] border border-divider-strong/80 rounded-lg pl-8 pr-3 py-1.5 text-xs text-secondary focus:outline-none focus:border-purple-500"
              />
            </div>
          )}
        </div>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-y-auto p-6 text-xs">
          {/* TAB 1: USER CREDENTIALS DATABASE TABLE */}
          {activeTab === 'credentials' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-subtle">
                <span>Displaying records in <code className="font-mono text-purple-300">/user_credentials</code></span>
                <span>{filteredCredentials.length} item(s)</span>
              </div>

              <div className="border border-divider rounded-lg overflow-hidden bg-[#0d1424]">
                <table className="w-full text-left">
                  <thead className="bg-[#111827] text-subtle border-b border-divider uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-4">User / Employee</th>
                      <th className="py-2.5 px-4">Corporate Email</th>
                      <th className="py-2.5 px-4">Role</th>
                      <th className="py-2.5 px-4">Credentials Status</th>
                      <th className="py-2.5 px-4">Email Verified</th>
                      <th className="py-2.5 px-4">Created At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {filteredCredentials.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">
                          No credential records found matching query.
                        </td>
                      </tr>
                    ) : (
                      filteredCredentials.map(cred => (
                        <tr key={cred.id} className="hover:bg-surface-raised/40 transition">
                          <td className="py-3 px-4">
                            <span className="font-semibold text-secondary block">{cred.name}</span>
                            <span className="text-[10px] font-mono text-subtle">{cred.employeeId}</span>
                          </td>
                          <td className="py-3 px-4 font-mono text-muted">{cred.email}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold font-mono ${
                                cred.role === 'ADMIN'
                                  ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                  : cred.role === 'HR'
                                  ? 'bg-purple-950 text-purple-300 border border-purple-800'
                                  : 'bg-surface-raised text-muted border border-divider-strong'
                              }`}
                            >
                              {cred.role}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                cred.status === 'Active'
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                  : 'bg-amber-950 text-amber-300 border border-amber-800'
                              }`}
                            >
                              {cred.status}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {cred.isEmailVerified ? (
                              <span className="flex items-center gap-1 text-emerald-400 font-semibold text-[11px]">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-amber-400 font-semibold text-[11px]">
                                <Clock className="w-3.5 h-3.5" /> Pending OTP
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-subtle font-mono text-[11px]">
                            {new Date(cred.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: EMAIL VERIFICATIONS & OTP DATABASE TABLE */}
          {activeTab === 'verifications' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-subtle">
                <span>Displaying records in <code className="font-mono text-blue-300">/email_verifications</code></span>
                <span>{filteredVerifications.length} token(s)</span>
              </div>

              <div className="border border-divider rounded-lg overflow-hidden bg-[#0d1424]">
                <table className="w-full text-left">
                  <thead className="bg-[#111827] text-subtle border-b border-divider uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-4">Email Target</th>
                      <th className="py-2.5 px-4">OTP Token</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Purpose</th>
                      <th className="py-2.5 px-4">Attempts</th>
                      <th className="py-2.5 px-4">Expires At</th>
                      <th className="py-2.5 px-4">Dispatched</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {filteredVerifications.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-slate-500">
                          No email verification records generated yet. Use the Live OTP Tester tab to dispatch a test code.
                        </td>
                      </tr>
                    ) : (
                      filteredVerifications.map(verif => (
                        <tr key={verif.id} className="hover:bg-surface-raised/40 transition">
                          <td className="py-3 px-4 font-mono text-secondary">{verif.email}</td>
                          <td className="py-3 px-4">
                            <span className="font-mono font-bold text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800">
                              {verif.otpCode}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                verif.status === 'Verified'
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                  : verif.status === 'Pending'
                                  ? 'bg-amber-950 text-amber-300 border border-amber-800'
                                  : 'bg-rose-950 text-rose-300 border border-rose-800'
                              }`}
                            >
                              {verif.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-muted">{verif.purpose.replace(/_/g, ' ')}</td>
                          <td className="py-3 px-4 font-mono text-subtle">
                            {verif.attempts} / {verif.maxAttempts}
                          </td>
                          <td className="py-3 px-4 text-subtle font-mono text-[10px]">
                            {new Date(verif.expiresAt).toLocaleTimeString()}
                          </td>
                          <td className="py-3 px-4 text-subtle font-mono text-[10px]">
                            {new Date(verif.dispatchedAt).toLocaleTimeString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: LIVE OTP & EMAIL VERIFICATION TESTER */}
          {activeTab === 'tester' && (
            <div className="max-w-2xl mx-auto space-y-5 py-2">
              <div className="p-4 bg-[#111827] border border-divider rounded-xl space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <h4 className="text-sm font-bold text-primary">Live Firebase Email OTP Simulator</h4>
                </div>
                <p className="text-xs text-subtle">
                  Generate 6-digit OTP verification codes, test persistence in the <code className="text-blue-300 font-mono">email_verifications</code> collection, and verify them in real-time.
                </p>

                {testResult && (
                  <div
                    className={`p-3 rounded-lg border flex items-start gap-2 ${
                      testResult.type === 'success'
                        ? 'bg-emerald-950/80 border-emerald-800 text-emerald-300'
                        : 'bg-rose-950/80 border-rose-800 text-rose-300'
                    }`}
                  >
                    {testResult.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                    )}
                    <span>{testResult.message}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Action 1: Dispatch OTP */}
                  <div className="p-4 bg-surface border border-divider rounded-lg space-y-3">
                    <span className="text-xs font-semibold text-secondary block">Step 1: Generate & Dispatch OTP</span>
                    <div>
                      <label className="text-[10px] uppercase text-subtle block mb-1">Corporate Email</label>
                      <input
                        type="email"
                        value={testEmail}
                        onChange={e => setTestEmail(e.target.value)}
                        className="w-full bg-[#111827] border border-divider-strong rounded px-3 py-1.5 text-xs text-primary font-mono focus:outline-none focus:border-purple-500"
                        placeholder="user@dayflow.com"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={testLoading || !testEmail}
                      onClick={handleTestSendOtp}
                      className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-primary-strong font-semibold rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer transition disabled:opacity-50"
                    >
                      {testLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Dispatch Verification Code
                    </button>
                  </div>

                  {/* Action 2: Verify OTP */}
                  <div className="p-4 bg-surface border border-divider rounded-lg space-y-3">
                    <span className="text-xs font-semibold text-secondary block">Step 2: Verify 6-Digit Code</span>
                    <div>
                      <label className="text-[10px] uppercase text-subtle block mb-1">Enter OTP Code</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={testOtp}
                        onChange={e => setTestOtp(e.target.value.replace(/\D/g, ''))}
                        className="w-full bg-[#111827] border border-divider-strong rounded px-3 py-1.5 text-xs text-primary font-mono tracking-widest text-center focus:outline-none focus:border-emerald-500"
                        placeholder="6 digits"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={testLoading || testOtp.length < 4}
                      onClick={handleTestVerifyOtp}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-primary-strong font-semibold rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer transition disabled:opacity-50"
                    >
                      {testLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      Verify & Activate Email
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
