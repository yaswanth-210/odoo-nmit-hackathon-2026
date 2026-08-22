import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Plus,
  X,
  AlertCircle,
  CheckCircle2,
  CalendarDays,
  FileCheck2,
  Clock,
  Trash2,
  Send,
  Percent,
  IndianRupee,
  Calculator,
  Info,
  CalendarCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import { LeaveRequest, LeaveType, WorkAssignment } from '../types.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { StatCard } from '../components/StatCard.tsx';
import { LeaveCalendar } from '../components/LeaveCalendar.tsx';
import { formatINR } from '../utils/formatters.ts';

export const EmployeeLeave: React.FC = () => {
  const { user, employee, refreshUser } = useAuth();
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [projects, setProjects] = useState<WorkAssignment[]>([]);
  const [balance, setBalance] = useState<{ paid: number; sick: number; unpaidUsed: number }>({
    paid: 18,
    sick: 9,
    unpaidUsed: 0,
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'calendar' | 'history'>('calendar');

  // Form State
  const [leaveType, setLeaveType] = useState<LeaveType>('Paid Leave');
  const [durationMode, setDurationMode] = useState<'Full Day' | 'Half Day (Morning)' | 'Half Day (Afternoon)'>('Full Day');
  const [startDate, setStartDate] = useState(new Date().toISOString().substring(0, 10));
  const [endDate, setEndDate] = useState(new Date().toISOString().substring(0, 10));
  const [days, setDays] = useState(1);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const [data, projData] = await Promise.all([
        api.getMyLeaves(),
        api.getMyProjects().catch(() => []),
      ]);
      setLeaves(data.leaves);
      setProjects(projData);
      if (data.balance) {
        setBalance(data.balance);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, [user]);

  // Recalculate days when start/end change or duration mode changes
  useEffect(() => {
    if (durationMode !== 'Full Day') {
      setDays(0.5);
      setEndDate(startDate);
    } else if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = end.getTime() - start.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      setDays(Math.max(1, diffDays));
    }
  }, [startDate, endDate, durationMode]);

  // Salary calculations for preview
  const monthlyGross = employee?.salaryDetails?.grossSalary ? Math.round(employee.salaryDetails.grossSalary / 12) : 75000;
  const dailyRate = Math.round(monthlyGross / 30);
  const calculatedCutPercent = Number(((days / 30) * 100).toFixed(2));
  const calculatedCutAmount = Math.round(days * dailyRate);

  // Month approved leaves calculation (for August 2026 / current month)
  const currentMonthStr = '2026-08';
  const approvedLeavesThisMonth = leaves.filter(l => l.status === 'Approved' && l.startDate.startsWith(currentMonthStr));
  const totalApprovedDaysThisMonth = approvedLeavesThisMonth.reduce((sum, l) => sum + (l.days || 1), 0);
  const totalLeaveSalaryCutAmount = approvedLeavesThisMonth.reduce((sum, l) => sum + (l.salaryCutAmount || Math.round((l.days || 1) * dailyRate)), 0);
  const totalLeaveSalaryCutPercent = Number(((totalApprovedDaysThisMonth / 30) * 100).toFixed(2));

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setStatusMessage({ text: 'Please provide a justification or reason for leave.', type: 'error' });
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);
    try {
      const isHalf = durationMode !== 'Full Day';
      await api.applyLeave({
        leaveType,
        startDate,
        endDate: isHalf ? startDate : endDate,
        days: isHalf ? 0.5 : Number(days),
        isHalfDay: isHalf,
        halfDaySession: durationMode === 'Half Day (Morning)' ? 'First Half (Morning)' : durationMode === 'Half Day (Afternoon)' ? 'Second Half (Afternoon)' : undefined,
        reason,
        salaryCutPercentage: calculatedCutPercent,
        salaryCutAmount: calculatedCutAmount,
        dailyRate,
      });
      setIsModalOpen(false);
      setReason('');
      setStatusMessage({
        text: `Leave application (${isHalf ? '0.5 Day' : `${days} Days`}) submitted successfully. Estimated deduction: ${calculatedCutPercent}% (${formatINR(calculatedCutAmount)}).`,
        type: 'success',
      });
      fetchLeaves();
      refreshUser();
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'Failed to submit leave.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLeave = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this pending leave application?')) return;
    try {
      await api.cancelLeave(id);
      setStatusMessage({ text: 'Leave application cancelled.', type: 'success' });
      fetchLeaves();
      refreshUser();
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'Failed to cancel leave.', type: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#111726] border border-divider rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-sm font-bold text-primary uppercase tracking-wider flex items-center gap-2">
            <Calendar className="w-4 h-4 text-purple-400" />
            Time Off & Leave Management
          </h1>
          <p className="text-[11px] text-subtle mt-0.5">
            Interactive schedule calendar, half-day/full-day leave applications, and live salary cut calculations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Tab Selector */}
          <div className="flex bg-surface p-0.5 rounded border border-divider text-xs">
            <button
              onClick={() => setActiveTab('calendar')}
              className={`px-3 py-1 rounded font-medium transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'calendar'
                  ? 'bg-purple-600 text-primary-strong shadow-xs'
                  : 'text-subtle hover:text-secondary'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Calendar View
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1 rounded font-medium transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'history'
                  ? 'bg-purple-600 text-primary-strong shadow-xs'
                  : 'text-subtle hover:text-secondary'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Applications History ({leaves.length})
            </button>
          </div>

          <button
            id="btn-open-apply-leave"
            onClick={() => setIsModalOpen(true)}
            className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-primary-strong text-xs font-semibold rounded border border-purple-500 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Apply For Leave
          </button>
        </div>
      </div>

      {/* Status banner */}
      {statusMessage && (
        <div
          className={`p-3 rounded border text-xs flex items-center justify-between transition ${
            statusMessage.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-800 text-emerald-300'
              : 'bg-rose-950/70 border-rose-800 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-subtle hover:text-primary-strong text-[11px]">
            Dismiss
          </button>
        </div>
      )}

      {/* Leave Quota & Financial Impact Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Available Paid Leave"
          value={`${balance.paid} Days`}
          subtitle="Vacation & Annual entitlement"
          icon={CalendarDays}
          iconColor="text-purple-400"
          badge={{ text: 'Allocated', type: 'purple' }}
        />
        <StatCard
          title="Available Sick Leave"
          value={`${balance.sick} Days`}
          subtitle="Health & medical leaves"
          icon={FileCheck2}
          iconColor="text-blue-400"
          badge={{ text: 'Medical', type: 'neutral' }}
        />
        <StatCard
          title="Approved Leave Days"
          value={`${totalApprovedDaysThisMonth} Days`}
          subtitle={`Month cycle (${currentMonthStr})`}
          icon={CalendarCheck}
          iconColor="text-sky-400"
          badge={{ text: `${totalApprovedDaysThisMonth}d Taken`, type: 'neutral' }}
        />
        <StatCard
          title="Salary Deduction (Leaves)"
          value={formatINR(totalLeaveSalaryCutAmount)}
          subtitle={`${totalLeaveSalaryCutPercent}% of monthly gross`}
          icon={IndianRupee}
          iconColor="text-amber-400"
          badge={{ text: totalLeaveSalaryCutAmount > 0 ? `-${totalLeaveSalaryCutPercent}%` : '₹0', type: totalLeaveSalaryCutAmount > 0 ? 'warning' : 'success' }}
        />
      </div>

      {/* Main View: Calendar or History */}
      {activeTab === 'calendar' ? (
        <LeaveCalendar
          leaves={leaves}
          projects={projects}
          title="My Leave Schedule & Status Calendar"
          subtitle="Color-coded tracking of approved paid leaves, half days, pending requests, and project work dates."
          showEmployeeName={false}
          onRequestLeaveClick={() => setIsModalOpen(true)}
        />
      ) : (
        /* Leave History Table */
        <div className="bg-[#111726] border border-divider rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-[#0d1322] border-b border-divider flex items-center justify-between">
            <span className="text-xs font-bold text-secondary uppercase tracking-wider">Leave Applications History</span>
            <span className="text-[11px] text-subtle font-mono">{leaves.length} requests total</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] text-subtle uppercase bg-surface border-b border-divider">
                <tr>
                  <th className="py-2.5 px-3">Leave Category</th>
                  <th className="py-2.5 px-3">Dates</th>
                  <th className="py-2.5 px-3">Duration</th>
                  <th className="py-2.5 px-3">Salary Cut Impact</th>
                  <th className="py-2.5 px-3">Reason / Justification</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Admin Comments / Approver</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      Loading leave requests...
                    </td>
                  </tr>
                ) : leaves.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      No leave requests found. Click "Apply For Leave" to submit.
                    </td>
                  </tr>
                ) : (
                  leaves.map(l => {
                    const isHalf = l.isHalfDay || l.days === 0.5;
                    const cutPct = l.salaryCutPercentage ?? Number(((l.days / 30) * 100).toFixed(2));
                    const cutAmt = l.salaryCutAmount ?? Math.round(l.days * dailyRate);

                    return (
                      <tr key={l.id} className="hover:bg-surface-raised/30 transition">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-secondary block">{l.leaveType}</span>
                          {isHalf && (
                            <span className="text-[10px] text-sky-400 font-medium font-mono">
                              {l.halfDaySession || 'Half Day (0.5d)'}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-muted">
                          {l.startDate} {l.startDate !== l.endDate ? `→ ${l.endDate}` : ''}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold">
                          <span className={isHalf ? 'text-sky-300' : 'text-purple-300'}>
                            {isHalf ? '0.5d (Half Day)' : `${l.days}d (Full Day)`}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5 font-mono text-[11px]">
                            <span className="text-rose-400 font-bold">-{cutPct}%</span>
                            <span className="text-subtle">({formatINR(cutAmt)})</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-muted max-w-xs truncate" title={l.reason}>
                          {l.reason}
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusBadge status={l.status} size="sm" />
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-subtle">
                          {l.adminComment ? (
                            <span>
                              {l.adminComment} {l.approvedBy ? `(by ${l.approvedBy})` : ''}
                            </span>
                          ) : (
                            <span className="text-slate-600">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {l.status === 'Pending' ? (
                            <button
                              onClick={() => handleCancelLeave(l.id)}
                              className="px-2 py-1 text-[10px] text-rose-400 hover:text-rose-300 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 rounded inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              Cancel
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-500">Locked</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Apply Leave Modal with Half Day & Live Salary Cut Breakdown */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-[#0f172a] border border-divider-strong/80 rounded-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#141e33] border-b border-divider">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-secondary">Apply For Time Off / Leave</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-subtle hover:text-primary-strong rounded p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApplyLeave} className="p-5 space-y-4 text-xs">
              {/* Category */}
              <div>
                <label className="block text-muted font-medium mb-1">Leave Category</label>
                <select
                  value={leaveType}
                  onChange={e => setLeaveType(e.target.value as LeaveType)}
                  className="w-full bg-[#111827] border border-divider-strong rounded px-3 py-2 text-primary focus:outline-none focus:border-purple-500"
                >
                  <option value="Paid Leave">Paid Leave (Available: {balance.paid} days)</option>
                  <option value="Sick Leave">Sick Leave (Available: {balance.sick} days)</option>
                  <option value="Unpaid Leave">Unpaid Leave / Loss of Pay (LOP)</option>
                </select>
              </div>

              {/* Duration Type: Full Day vs Half Day */}
              <div>
                <label className="block text-muted font-medium mb-1">Leave Duration Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Full Day', 'Half Day (Morning)', 'Half Day (Afternoon)'] as const).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDurationMode(mode)}
                      className={`p-2 rounded border text-center transition cursor-pointer text-[11px] font-medium ${
                        durationMode === mode
                          ? 'bg-purple-950/80 border-purple-500 text-purple-300 font-semibold'
                          : 'bg-[#111827] border-divider-strong text-subtle hover:text-secondary'
                      }`}
                    >
                      {mode === 'Full Day' ? '1.0 Full Day(s)' : mode === 'Half Day (Morning)' ? '0.5d First Half (AM)' : '0.5d Second Half (PM)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted font-medium mb-1">
                    {durationMode === 'Full Day' ? 'Start Date' : 'Date of Half Day'}
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full bg-[#111827] border border-divider-strong rounded px-2.5 py-1.5 text-primary font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-muted font-medium mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    disabled={durationMode !== 'Full Day'}
                    value={durationMode !== 'Full Day' ? startDate : endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className={`w-full bg-[#111827] border border-divider-strong rounded px-2.5 py-1.5 text-primary font-mono focus:outline-none focus:border-purple-500 ${
                      durationMode !== 'Full Day' ? 'opacity-60 cursor-not-allowed bg-background' : ''
                    }`}
                  />
                </div>
              </div>

              {/* Total Leave Days & Live Salary Cut Display */}
              <div className="p-3 bg-surface border border-purple-900/40 rounded-lg space-y-2">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-divider">
                  <div className="flex items-center gap-1.5 text-muted font-medium">
                    <Calculator className="w-3.5 h-3.5 text-purple-400" />
                    <span>Applied Duration:</span>
                  </div>
                  <span className="font-mono font-bold text-sm text-purple-300">
                    {durationMode !== 'Full Day' ? '0.5 Day (Half Day)' : `${days} Day(s)`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div className="p-2 bg-[#0d1322] rounded border border-slate-300/80 dark:border-divider/80">
                    <span className="text-subtle block text-[10px]">Salary Cut Percentage</span>
                    <span className="text-xs font-mono font-bold text-rose-400 mt-0.5 block">
                      {calculatedCutPercent}% of monthly pay
                    </span>
                  </div>
                  <div className="p-2 bg-[#0d1322] rounded border border-slate-300/80 dark:border-divider/80">
                    <span className="text-subtle block text-[10px]">Calculated Cut Amount</span>
                    <span className="text-xs font-mono font-bold text-amber-300 mt-0.5 block">
                      {formatINR(calculatedCutAmount)}
                    </span>
                  </div>
                </div>

                <div className="text-[10px] text-subtle flex items-center gap-1">
                  <Info className="w-3 h-3 text-purple-400 shrink-0" />
                  <span>Daily Rate: {formatINR(dailyRate)}/day (based on {formatINR(monthlyGross)}/mo gross salary).</span>
                </div>
              </div>

              <div>
                <label className="block text-muted font-medium mb-1">Reason for Leave</label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  placeholder="State the reason or justification for your time off..."
                  className="w-full bg-[#111827] border border-divider-strong rounded px-3 py-2 text-primary focus:outline-none focus:border-purple-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-divider">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 bg-surface-raised hover:bg-surface-elevated text-muted font-medium rounded border border-divider-strong cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="btn-submit-apply-leave"
                  disabled={submitting}
                  className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-primary-strong font-semibold rounded border border-purple-500 flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Submitting...' : 'Submit Leave Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
