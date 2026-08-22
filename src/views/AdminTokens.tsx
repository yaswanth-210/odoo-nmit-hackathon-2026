import React, { useState, useEffect } from 'react';
import {
  Ticket,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Eye,
  IndianRupee,
  Paperclip,
  X,
  MessageSquare,
  AlertCircle,
  Building2,
  Laptop,
  Coins,
  Receipt,
  Building,
  Wrench,
  HelpCircle,
  Check,
  Send,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import { TokenRequest, TokenCategory, TokenPriority, TokenStatus } from '../types.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { StatCard } from '../components/StatCard.tsx';
import { formatINR } from '../utils/formatters.ts';

const CATEGORIES: { label: TokenCategory; icon: any }[] = [
  { label: 'Hardware / Laptop Repair', icon: Laptop },
  { label: 'Salary Advance / Loan', icon: Coins },
  { label: 'Expense / Reimbursement', icon: Receipt },
  { label: 'Workplace / Facilities', icon: Building },
  { label: 'IT / Technical Support', icon: Wrench },
  { label: 'Other', icon: HelpCircle },
];

export const AdminTokens: React.FC = () => {
  const { user } = useAuth();
  const [tokens, setTokens] = useState<TokenRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Token for Inspection & Action
  const [selectedToken, setSelectedToken] = useState<TokenRequest | null>(null);
  const [actionModalType, setActionModalType] = useState<'approve' | 'reject' | 'resolve' | null>(null);
  const [adminComment, setAdminComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchTokens = async () => {
    setLoading(true);
    try {
      const data = await api.getAllTokens({
        status: statusFilter !== 'All' ? statusFilter : undefined,
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
      });
      setTokens(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching admin tokens:', err);
      setTokens([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTokens();
  }, [statusFilter, categoryFilter]);

  const departments = Array.from(new Set((tokens || []).map((t) => t.department).filter(Boolean)));

  const handleUpdateStatus = async (status: TokenStatus) => {
    if (!selectedToken) return;
    if (status === 'Rejected' && !adminComment.trim()) {
      setStatusMessage({ text: 'Please provide a reason when rejecting a token request.', type: 'error' });
      return;
    }

    setActionLoading(true);
    setStatusMessage(null);

    try {
      const updated = await api.updateTokenStatus(selectedToken.id, {
        status,
        adminComment: adminComment.trim() || (status === 'Approved' ? 'Approved by HR/Admin' : 'Resolved by HR/Admin'),
      });

      setStatusMessage({
        text: `Token for "${updated.employeeName}" marked as ${status} successfully.`,
        type: 'success',
      });

      setSelectedToken(null);
      setActionModalType(null);
      setAdminComment('');
      fetchTokens();
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'Failed to update token status.', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const filteredTokens = tokens.filter((t) => {
    const matchesSearch =
      t.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = departmentFilter === 'All' || t.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  const pendingTokens = tokens.filter((t) => t.status === 'Pending');
  const pendingCount = pendingTokens.length;
  const approvedCount = tokens.filter((t) => t.status === 'Approved').length;
  const resolvedCount = tokens.filter((t) => t.status === 'Resolved').length;

  const totalPendingAmount = pendingTokens.reduce((acc, t) => acc + (t.amount || 0), 0);
  const totalApprovedAmount = tokens
    .filter((t) => t.status === 'Approved' || t.status === 'Resolved')
    .reduce((acc, t) => acc + (t.amount || 0), 0);

  const getPriorityBadge = (p: TokenPriority) => {
    switch (p) {
      case 'Urgent':
        return <span className="px-2 py-0.5 text-[10px] font-bold bg-rose-950/80 border border-rose-800 text-rose-300 rounded animate-pulse">URGENT</span>;
      case 'High':
        return <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-950/80 border border-amber-800 text-amber-300 rounded">HIGH</span>;
      case 'Medium':
        return <span className="px-2 py-0.5 text-[10px] font-medium bg-blue-950/80 border border-blue-800 text-blue-300 rounded">MEDIUM</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-medium bg-slate-800 text-slate-300 rounded">LOW</span>;
    }
  };

  const getCategoryIcon = (cat: TokenCategory) => {
    const item = CATEGORIES.find((c) => c.label === cat);
    const IconComponent = item ? item.icon : HelpCircle;
    return <IconComponent className="w-4 h-4 text-purple-400" />;
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111726] border border-slate-800 rounded-xl p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Ticket className="w-6 h-6 text-purple-400" />
            <h1 className="text-xl font-bold text-white tracking-tight">Token Requests & Company Claims Hub</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Review and approve employee requests for hardware/laptop repair coverage, emergency salary advances, expense claims, and IT support.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-lg bg-[#0a0f1c] border border-slate-800 text-xs font-mono text-purple-300">
            {user?.role === 'ADMIN' ? 'Administrator Oversight' : 'HR Operations Hub'}
          </span>
        </div>
      </div>

      {/* Status Alerts */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-800 text-emerald-300'
              : 'bg-rose-950/70 border-rose-800 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
            <span>{statusMessage.text}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-200">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Pending Review"
          value={pendingCount.toString()}
          subtitle="Awaiting approval action"
          icon={Clock}
          trend={{ value: pendingCount > 0 ? `${pendingCount} open` : 'All cleared', positive: pendingCount === 0 }}
        />
        <StatCard
          title="Pending Claims Value"
          value={formatINR(totalPendingAmount)}
          subtitle="Estimated requested coverage"
          icon={IndianRupee}
        />
        <StatCard
          title="Approved Claims"
          value={approvedCount.toString()}
          subtitle={`${resolvedCount} marked as resolved`}
          icon={CheckCircle2}
        />
        <StatCard
          title="Disbursed / Covered"
          value={formatINR(totalApprovedAmount)}
          subtitle="Total company financial support"
          icon={Coins}
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#111726] border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by employee name, ID, title, or issue details..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0a0f1c] border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto">
          {departments.length > 0 && (
            <div className="flex items-center gap-1.5 bg-[#0a0f1c] border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-300">
              <Building2 className="w-3.5 h-3.5 text-purple-400" />
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="bg-transparent border-none text-xs text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="All" className="bg-[#0f172a]">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d} className="bg-[#0f172a]">{d}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5 bg-[#0a0f1c] border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-300">
            <Filter className="w-3.5 h-3.5 text-purple-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent border-none text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="All" className="bg-[#0f172a]">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.label} value={c.label} className="bg-[#0f172a]">{c.label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-[#0a0f1c] border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-300">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="All" className="bg-[#0f172a]">All Statuses</option>
              <option value="Pending" className="bg-[#0f172a]">Pending Review</option>
              <option value="Approved" className="bg-[#0f172a]">Approved</option>
              <option value="Rejected" className="bg-[#0f172a]">Rejected</option>
              <option value="Resolved" className="bg-[#0f172a]">Resolved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tokens List */}
      <div className="bg-[#111726] border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <Ticket className="w-4 h-4 text-purple-400" />
            All Employee Token Requests ({filteredTokens.length})
          </h2>
          <span className="text-[11px] text-slate-400 font-mono">
            {pendingCount} requiring action
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-3">
            <div className="w-7 h-7 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
            <span>Loading token claims and requests...</span>
          </div>
        ) : filteredTokens.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400">
              <Ticket className="w-6 h-6 opacity-60" />
            </div>
            <p className="font-medium text-slate-300">No token requests found</p>
            <p className="text-slate-500 text-[11px]">When employees raise claims or repair requests, they will appear here for review.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredTokens.map((token) => (
              <div
                key={token.id}
                className={`p-4 sm:p-5 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  token.status === 'Pending' ? 'bg-[#12192e] hover:bg-[#151e38]' : 'hover:bg-[#131d33]'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-lg bg-[#0d1424] border border-slate-700/60 shrink-0 mt-0.5">
                    {getCategoryIcon(token.category)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-white hover:text-purple-300 transition">
                        {token.title}
                      </span>
                      {getPriorityBadge(token.priority)}
                      <StatusBadge status={token.status} size="sm" />
                    </div>

                    <div className="flex items-center gap-2.5 text-[11px] text-slate-400 mt-1 flex-wrap">
                      <span className="font-semibold text-slate-200">{token.employeeName}</span>
                      <span className="font-mono text-purple-300">({token.employeeId})</span>
                      <span>&bull;</span>
                      <span className="text-slate-300">{token.department}</span>
                      <span>&bull;</span>
                      <span className="text-purple-400">{token.category}</span>
                      <span>&bull;</span>
                      <span>{new Date(token.createdAt).toLocaleDateString()}</span>
                      {token.amount !== undefined && token.amount > 0 && (
                        <>
                          <span>&bull;</span>
                          <span className="font-bold text-emerald-400">
                            Claim: ₹{token.amount.toLocaleString('en-IN')}
                          </span>
                        </>
                      )}
                      {token.attachment && (
                        <>
                          <span>&bull;</span>
                          <span className="text-indigo-400 flex items-center gap-1 font-medium">
                            <Paperclip className="w-3 h-3" /> Receipt File
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 mt-2 line-clamp-2 leading-relaxed">
                      {token.description}
                    </p>

                    {token.adminComment && (
                      <div className="mt-2.5 p-2 rounded bg-[#0a0f1c] border border-purple-900/40 text-xs text-purple-200 flex items-start gap-2">
                        <MessageSquare className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold text-purple-300">HR / Admin Resolution: </span>
                          <span>{token.adminComment}</span>
                          {token.approvedBy && (
                            <span className="text-[10px] text-slate-400 block mt-0.5">— Actioned by {token.approvedBy}</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
                  <button
                    onClick={() => {
                      setSelectedToken(token);
                      setActionModalType(null);
                    }}
                    className="px-3 py-1.5 bg-[#0a0f1c] hover:bg-slate-800 text-slate-300 text-xs font-medium rounded border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-purple-400" />
                    Inspect
                  </button>

                  {token.status === 'Pending' && (
                    <>
                      <button
                        onClick={() => {
                          setSelectedToken(token);
                          setActionModalType('approve');
                          setAdminComment('');
                        }}
                        className="px-3 py-1.5 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 text-xs font-semibold rounded border border-emerald-700/80 transition flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        onClick={() => {
                          setSelectedToken(token);
                          setActionModalType('reject');
                          setAdminComment('');
                        }}
                        className="px-3 py-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-300 text-xs font-semibold rounded border border-rose-700/80 transition flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </>
                  )}

                  {token.status === 'Approved' && (
                    <button
                      onClick={() => {
                        setSelectedToken(token);
                        setActionModalType('resolve');
                        setAdminComment('');
                      }}
                      className="px-3 py-1.5 bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 text-xs font-semibold rounded border border-indigo-700/80 transition flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* INSPECT OR ACTION MODAL */}
      {selectedToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-[#111726] border border-slate-800 rounded-xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#0d1322]">
              <div className="flex items-center gap-2">
                {getCategoryIcon(selectedToken.category)}
                <h3 className="text-sm font-bold text-white">
                  {actionModalType ? `Action: ${actionModalType.toUpperCase()} Request` : 'Inspect Token Request'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setSelectedToken(null);
                  setActionModalType(null);
                }}
                className="text-slate-400 hover:text-slate-200 transition p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs overflow-y-auto">
              {/* Employee & Token Overview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#0a0f1c] p-3 rounded-lg border border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Employee</span>
                  <span className="font-semibold text-slate-200 mt-1 block truncate">{selectedToken.employeeName}</span>
                  <span className="text-[10px] font-mono text-purple-300">{selectedToken.employeeId}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Department</span>
                  <span className="font-semibold text-slate-200 mt-1 block truncate">{selectedToken.department}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Status</span>
                  <div className="mt-1"><StatusBadge status={selectedToken.status} /></div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Claim Amount</span>
                  <span className="text-sm font-bold text-emerald-400 mt-1 block">
                    {selectedToken.amount ? `₹${selectedToken.amount.toLocaleString('en-IN')}` : 'Non-monetary'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Subject / Title</span>
                <p className="font-semibold text-white text-xs p-2.5 bg-[#0a0f1c] border border-slate-800 rounded-lg">
                  {selectedToken.title}
                </p>
              </div>

              <div>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Issue Description & Reason</span>
                <div className="p-3 bg-[#0a0f1c] border border-slate-800 rounded-lg text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {selectedToken.description}
                </div>
              </div>

              {selectedToken.attachment && (
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Attached Bill / Document Preview</span>
                  <div className="p-2 bg-[#0a0f1c] border border-slate-800 rounded-lg flex items-center justify-center overflow-hidden max-h-56">
                    {selectedToken.attachment.startsWith('data:image') ? (
                      <img
                        src={selectedToken.attachment}
                        alt="Receipt preview"
                        className="max-h-52 object-contain rounded"
                      />
                    ) : (
                      <a
                        href={selectedToken.attachment}
                        download="receipt_document"
                        className="text-purple-400 hover:underline flex items-center gap-1.5 p-4"
                      >
                        <Paperclip className="w-4 h-4" /> Download Attached Document
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Action Form when clicking Approve/Reject/Resolve */}
              {actionModalType && (
                <div className="p-4 bg-[#0d1527] border border-purple-800/80 rounded-xl space-y-3">
                  <div className="flex items-center gap-2 font-bold text-purple-200">
                    <MessageSquare className="w-4 h-4 text-purple-400" />
                    <span>
                      {actionModalType === 'approve'
                        ? 'Approve Token / Authorize Claim'
                        : actionModalType === 'reject'
                        ? 'Reject Token Request'
                        : 'Mark Request as Resolved / Paid'}
                    </span>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      {actionModalType === 'reject' ? 'Reason for Rejection *' : 'HR / Management Remarks (Optional)'}
                    </label>
                    <textarea
                      rows={2}
                      placeholder={
                        actionModalType === 'approve'
                          ? 'e.g. Approved. Reimbursement will be credited with next salary cycle.'
                          : actionModalType === 'reject'
                          ? 'e.g. Repair quote exceeds policy limits or requires vendor invoice verification.'
                          : 'e.g. Amount disbursed / Laptop fixed and verified.'
                      }
                      value={adminComment}
                      onChange={(e) => setAdminComment(e.target.value)}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg p-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500 resize-none text-xs"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setActionModalType(null)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition cursor-pointer"
                    >
                      Cancel Action
                    </button>
                    {actionModalType === 'approve' && (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleUpdateStatus('Approved')}
                        className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-xs transition disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {actionLoading ? 'Approving...' : 'Confirm Approval'}
                      </button>
                    )}
                    {actionModalType === 'reject' && (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleUpdateStatus('Rejected')}
                        className="flex items-center gap-1.5 px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded text-xs transition disabled:opacity-50 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        {actionLoading ? 'Rejecting...' : 'Confirm Rejection'}
                      </button>
                    )}
                    {actionModalType === 'resolve' && (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleUpdateStatus('Resolved')}
                        className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded text-xs transition disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {actionLoading ? 'Resolving...' : 'Confirm Resolved'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            {!actionModalType && (
              <div className="px-6 py-3 border-t border-slate-800 bg-[#0d1322] flex justify-between items-center">
                <div className="flex gap-2">
                  {selectedToken.status === 'Pending' && (
                    <>
                      <button
                        onClick={() => setActionModalType('approve')}
                        className="px-3 py-1.5 bg-emerald-950 hover:bg-emerald-900 text-emerald-300 text-xs font-semibold rounded border border-emerald-700 transition flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => setActionModalType('reject')}
                        className="px-3 py-1.5 bg-rose-950 hover:bg-rose-900 text-rose-300 text-xs font-semibold rounded border border-rose-700 transition flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {selectedToken.status === 'Approved' && (
                    <button
                      onClick={() => setActionModalType('resolve')}
                      className="px-3 py-1.5 bg-indigo-950 hover:bg-indigo-900 text-indigo-300 text-xs font-semibold rounded border border-indigo-700 transition flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                    </button>
                  )}
                </div>

                <button
                  onClick={() => setSelectedToken(null)}
                  className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
