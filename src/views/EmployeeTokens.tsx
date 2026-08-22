import React, { useState, useEffect, useRef } from 'react';
import {
  Ticket,
  Plus,
  X,
  AlertCircle,
  CheckCircle2,
  Clock,
  Send,
  IndianRupee,
  Wrench,
  HelpCircle,
  Laptop,
  Coins,
  Receipt,
  Building,
  Paperclip,
  Eye,
  Filter,
  Search,
  MessageSquare,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import { TokenRequest, TokenCategory, TokenPriority } from '../types.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { StatCard } from '../components/StatCard.tsx';
import { formatINR } from '../utils/formatters.ts';

const CATEGORIES: { label: TokenCategory; icon: any; description: string; hasAmount: boolean }[] = [
  {
    label: 'Hardware / Laptop Repair',
    icon: Laptop,
    description: 'Hardware malfunction, laptop screen, battery, charger, or keyboard repair requests/bills',
    hasAmount: true,
  },
  {
    label: 'Salary Advance / Loan',
    icon: Coins,
    description: 'Emergency salary advance, personal assistance loan, or health emergency support',
    hasAmount: true,
  },
  {
    label: 'Expense / Reimbursement',
    icon: Receipt,
    description: 'Official client travel, team meals, office supplies, or internet bills',
    hasAmount: true,
  },
  {
    label: 'Workplace / Facilities',
    icon: Building,
    description: 'Ergonomic seating, desk equipment, access card issues, or workspace logistics',
    hasAmount: false,
  },
  {
    label: 'IT / Technical Support',
    icon: Wrench,
    description: 'Software licenses, access credentials, cloud permissions, or VPN diagnostics',
    hasAmount: false,
  },
  {
    label: 'Other',
    icon: HelpCircle,
    description: 'General queries, administrative claims, or miscellaneous employee requests',
    hasAmount: true,
  },
];

export const EmployeeTokens: React.FC = () => {
  const { user } = useAuth();
  const [tokens, setTokens] = useState<TokenRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedToken, setSelectedToken] = useState<TokenRequest | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Form State
  const [category, setCategory] = useState<TokenCategory>('Hardware / Laptop Repair');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [priority, setPriority] = useState<TokenPriority>('Medium');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState<string>('');
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchTokens = async () => {
    setLoading(true);
    try {
      const data = await api.getMyTokens({
        status: statusFilter !== 'All' ? statusFilter : undefined,
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
      });
      setTokens(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching tokens:', err);
      setTokens([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTokens();
  }, [statusFilter, categoryFilter]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setStatusMessage({ text: 'File size must be under 4MB.', type: 'error' });
      return;
    }
    setAttachmentName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setAttachment(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setStatusMessage({ text: 'Please fill in both the title and a detailed description.', type: 'error' });
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);

    try {
      await api.createToken({
        category,
        title: title.trim(),
        description: description.trim(),
        amount: amount ? parseFloat(amount) : undefined,
        priority,
        attachment: attachment || undefined,
      });

      setStatusMessage({ text: 'Token raised successfully! HR & Management have been notified.', type: 'success' });
      setTitle('');
      setAmount('');
      setDescription('');
      setAttachment('');
      setAttachmentName('');
      setPriority('Medium');
      setIsModalOpen(false);
      fetchTokens();
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'Failed to raise token.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTokens = tokens.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const pendingCount = tokens.filter((t) => t.status === 'Pending').length;
  const approvedCount = tokens.filter((t) => t.status === 'Approved').length;
  const resolvedCount = tokens.filter((t) => t.status === 'Resolved').length;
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
            <h1 className="text-xl font-bold text-white tracking-tight">Support Tokens & Company Claims</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Raise requests for laptop repairs, emergency salary advances, expense reimbursements, or workplace issues.
          </p>
        </div>
        <button
          onClick={() => {
            setStatusMessage(null);
            setIsModalOpen(true);
          }}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-lg shadow-lg shadow-purple-900/20 transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Raise New Token / Claim
        </button>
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
          title="Total Raised"
          value={tokens.length.toString()}
          subtitle="All-time token submissions"
          icon={Ticket}
          trend={{ value: `${pendingCount} active`, positive: pendingCount === 0 }}
        />
        <StatCard
          title="Pending HR Review"
          value={pendingCount.toString()}
          subtitle="Awaiting management action"
          icon={Clock}
          trend={{ value: pendingCount > 0 ? 'In Review' : 'Up to date', positive: pendingCount === 0 }}
        />
        <StatCard
          title="Approved Claims"
          value={approvedCount.toString()}
          subtitle={`${resolvedCount} resolved / closed`}
          icon={CheckCircle2}
        />
        <StatCard
          title="Total Claim Value"
          value={formatINR(totalApprovedAmount)}
          subtitle="Approved company coverage"
          icon={IndianRupee}
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#111726] border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by token title, issue description, or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0a0f1c] border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto">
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
              <option value="Pending" className="bg-[#0f172a]">Pending</option>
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
            Your Submitted Tokens ({filteredTokens.length})
          </h2>
          <span className="text-[11px] text-slate-400 font-mono">Real-time status tracking</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-3">
            <div className="w-7 h-7 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
            <span>Loading your tokens...</span>
          </div>
        ) : filteredTokens.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400">
              <Ticket className="w-6 h-6 opacity-60" />
            </div>
            <p className="font-medium text-slate-300">No token requests found</p>
            <p className="text-slate-500 text-[11px] max-w-sm">
              Need company reimbursement for laptop repairs, a salary advance, or have workplace issues? Click "Raise New Token" above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredTokens.map((token) => (
              <div
                key={token.id}
                className="p-4 sm:p-5 hover:bg-[#131d33] transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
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

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1 flex-wrap">
                      <span className="text-purple-300 font-medium">{token.category}</span>
                      <span>&bull;</span>
                      <span>Created on {new Date(token.createdAt).toLocaleDateString()}</span>
                      {token.amount !== undefined && token.amount > 0 && (
                        <>
                          <span>&bull;</span>
                          <span className="font-semibold text-emerald-400 flex items-center">
                            Claim: ₹{token.amount.toLocaleString('en-IN')}
                          </span>
                        </>
                      )}
                      {token.attachment && (
                        <>
                          <span>&bull;</span>
                          <span className="text-indigo-400 flex items-center gap-1">
                            <Paperclip className="w-3 h-3" /> Receipt Attached
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 mt-2 line-clamp-2 leading-relaxed">
                      {token.description}
                    </p>

                    {token.adminComment && (
                      <div className="mt-2.5 p-2.5 rounded bg-[#0a0f1c] border border-purple-900/40 text-xs text-purple-200 flex items-start gap-2">
                        <MessageSquare className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold text-purple-300">HR / Management Note: </span>
                          <span>{token.adminComment}</span>
                          {token.approvedBy && (
                            <span className="text-[10px] text-slate-400 block mt-0.5">— Processed by {token.approvedBy}</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => setSelectedToken(token)}
                    className="px-3 py-1.5 bg-[#0a0f1c] hover:bg-slate-800 text-slate-300 text-xs font-medium rounded border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-purple-400" />
                    Inspect Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RAISE NEW TOKEN MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-[#111726] border border-slate-800 rounded-xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#0d1322]">
              <div className="flex items-center gap-2.5">
                <Ticket className="w-5 h-5 text-purple-400" />
                <h3 className="text-sm font-bold text-white">Raise Company Support Token / Claim</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 transition p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateToken} className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Category selector */}
              <div>
                <label className="block text-slate-300 font-medium mb-1.5">
                  Request Category <span className="text-rose-400">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const isSelected = category === cat.label;
                    return (
                      <button
                        key={cat.label}
                        type="button"
                        onClick={() => setCategory(cat.label)}
                        className={`p-2.5 text-left rounded-lg border flex items-start gap-2.5 transition cursor-pointer ${
                          isSelected
                            ? 'bg-purple-950/60 border-purple-600 text-purple-200'
                            : 'bg-[#0a0f1c] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                        }`}
                      >
                        <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${isSelected ? 'text-purple-400' : 'text-slate-500'}`} />
                        <div>
                          <div className={`font-semibold ${isSelected ? 'text-purple-200' : 'text-slate-300'}`}>{cat.label}</div>
                          <div className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{cat.description}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Issue Title / Subject <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MacBook Pro M2 battery replacement estimate / Travel reimbursement for client demo"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Amount & Priority row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Claim Amount in INR (₹) <span className="text-slate-500 font-normal">(Optional)</span>
                  </label>
                  <div className="relative">
                    <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="e.g. 4500 (leave blank if non-monetary)"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg pl-8 pr-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Specify estimated or billed amount for company payment/loan.</p>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Priority Level <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TokenPriority)}
                    className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-purple-500 cursor-pointer"
                  >
                    <option value="Low">Low - General inquiry / non-urgent</option>
                    <option value="Medium">Medium - Standard turnaround</option>
                    <option value="High">High - Work blocked / urgent repair</option>
                    <option value="Urgent">Urgent - Emergency / mission critical</option>
                  </select>
                </div>
              </div>

              {/* Detailed Description */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Detailed Description & Reason <span className="text-rose-400">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Explain the problem in detail: when it occurred, repair service quotes, purpose of loan, or travel breakdown for HR review..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg p-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500 resize-none leading-relaxed"
                />
              </div>

              {/* File Attachment / Receipt */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Attach Bill / Estimate / Receipt <span className="text-slate-500 font-normal">(Local computer or phone file)</span>
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-3 py-2 bg-[#0a0f1c] hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-lg text-xs transition cursor-pointer"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-purple-400" />
                    {attachmentName ? 'Change File' : 'Choose Local File'}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <span className="text-xs text-slate-400 truncate max-w-xs">
                    {attachmentName || 'No file chosen (optional)'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">Accepts images, receipts, PDF quotes up to 4MB.</p>
              </div>

              {/* Modal footer */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold rounded-lg shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Submitting...' : 'Submit Token to HR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INSPECT DETAIL MODAL */}
      {selectedToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-[#111726] border border-slate-800 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#0d1322]">
              <div className="flex items-center gap-2">
                {getCategoryIcon(selectedToken.category)}
                <h3 className="text-sm font-bold text-white">{selectedToken.title}</h3>
              </div>
              <button
                onClick={() => setSelectedToken(null)}
                className="text-slate-400 hover:text-slate-200 transition p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs overflow-y-auto">
              <div className="flex items-center justify-between bg-[#0a0f1c] p-3 rounded-lg border border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Status</span>
                  <div className="mt-1"><StatusBadge status={selectedToken.status} /></div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Priority</span>
                  <div className="mt-1">{getPriorityBadge(selectedToken.priority)}</div>
                </div>
                {selectedToken.amount !== undefined && (
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Claimed Amount</span>
                    <span className="text-sm font-bold text-emerald-400 mt-1 block">
                      ₹{selectedToken.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Issue Description</span>
                <div className="p-3 bg-[#0a0f1c] border border-slate-800 rounded-lg text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {selectedToken.description}
                </div>
              </div>

              {selectedToken.attachment && (
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Attached Receipt / Bill Preview</span>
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

              {selectedToken.adminComment && (
                <div className="p-3 bg-purple-950/40 border border-purple-800/60 rounded-lg text-xs text-purple-200 space-y-1">
                  <div className="font-semibold text-purple-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-purple-400" />
                    Management Resolution / Note
                  </div>
                  <p className="text-slate-300 leading-relaxed">{selectedToken.adminComment}</p>
                  {selectedToken.approvedBy && (
                    <p className="text-[10px] text-slate-400 pt-1">
                      Actioned by <strong className="text-purple-300">{selectedToken.approvedBy}</strong>
                      {selectedToken.updatedAt && ` on ${new Date(selectedToken.updatedAt).toLocaleString()}`}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-slate-800 bg-[#0d1322] flex justify-end">
              <button
                onClick={() => setSelectedToken(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
