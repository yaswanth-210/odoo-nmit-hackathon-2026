import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle,
  XCircle,
  Calendar,
  Clock,
  User,
  Percent,
  IndianRupee,
  Calculator,
  Info,
  Sliders,
  CheckCheck,
  AlertTriangle,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { LeaveRequest } from '../types.ts';
import { api } from '../services/api.ts';
import { formatINR } from '../utils/formatters.ts';
import { useAuth } from '../context/AuthContext.tsx';

interface LeaveApprovalModalProps {
  leave: LeaveRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedLeave: LeaveRequest, message: string) => void;
  initialMode?: 'Full' | 'Partial' | 'Reject';
}

export const LeaveApprovalModal: React.FC<LeaveApprovalModalProps> = ({
  leave,
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'Full',
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  if (!isOpen || !leave) return null;

  const totalRequestedDays = leave.requestedDays || leave.days || 1;
  const isOriginalHalfDay = leave.isHalfDay || totalRequestedDays === 0.5;

  const [decisionMode, setDecisionMode] = useState<'Full' | 'Partial' | 'Reject'>(
    initialMode || 'Full'
  );

  // Partial approval fields
  const [approvedDays, setApprovedDays] = useState<number>(
    initialMode === 'Partial'
      ? Math.max(0.5, Math.min(totalRequestedDays, totalRequestedDays > 1 ? totalRequestedDays - 1 : 0.5))
      : totalRequestedDays
  );
  const [approvedStartDate, setApprovedStartDate] = useState<string>(leave.startDate);
  const [approvedEndDate, setApprovedEndDate] = useState<string>(leave.endDate);
  const [isHalfDaySession, setIsHalfDaySession] = useState<boolean>(isOriginalHalfDay);
  const [halfDaySession, setHalfDaySession] = useState<'First Half (Morning)' | 'Second Half (Afternoon)'>(
    leave.halfDaySession || 'First Half (Morning)'
  );

  const [comment, setComment] = useState('');
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Daily rate and salary cut calculation
  const dailyRate = leave.dailyRate || Math.round((75000 / 30));

  // Current active effective days to approve
  const effectiveDays = decisionMode === 'Full' ? totalRequestedDays : decisionMode === 'Partial' ? approvedDays : 0;
  const salaryCutPercentage = Number(((effectiveDays / 30) * 100).toFixed(2));
  const salaryCutAmount = Math.round(effectiveDays * dailyRate);
  const unapprovedDays = Math.max(0, Number((totalRequestedDays - effectiveDays).toFixed(1)));

  // Generate suggested comment when mode or days change
  useEffect(() => {
    if (decisionMode === 'Full') {
      setComment(
        isAdmin
          ? `Approved in full (${totalRequestedDays}d) by Executive Admin. Impact: ${salaryCutPercentage}% salary deduction.`
          : `Approved in full (${totalRequestedDays}d) by HR Operations. Impact: ${salaryCutPercentage}% salary deduction.`
      );
    } else if (decisionMode === 'Partial') {
      setComment(
        `Partially approved for ${approvedDays} day(s) (${approvedStartDate} to ${approvedEndDate}). Remaining ${unapprovedDays} day(s) unapproved due to scheduling & coverage requirements.`
      );
    } else {
      setComment('Leave request declined per company staffing policies and operational requirements.');
    }
  }, [decisionMode, approvedDays, approvedStartDate, approvedEndDate]);

  // Adjust half-day flag when approvedDays is 0.5 or ends with .5
  const handleDaysChange = (val: number) => {
    const clamped = Math.max(0.5, Math.min(totalRequestedDays, Number(val.toFixed(1))));
    setApprovedDays(clamped);
    if (clamped === 0.5 || String(clamped).endsWith('.5')) {
      setIsHalfDaySession(true);
    } else {
      setIsHalfDaySession(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setProcessing(true);

    try {
      if (decisionMode === 'Reject') {
        const rejected = await api.rejectLeave(leave.id, comment || 'Declined by reviewer.');
        onSuccess(
          rejected,
          `Leave request for ${leave.employeeName} (${leave.employeeId}) has been rejected.`
        );
      } else if (decisionMode === 'Full') {
        const approved = await api.approveLeave(leave.id, {
          comment,
          approvedDays: totalRequestedDays,
          approvedStartDate: leave.startDate,
          approvedEndDate: leave.endDate,
          isHalfDay: isOriginalHalfDay,
          halfDaySession: leave.halfDaySession,
        });
        onSuccess(
          approved,
          `Leave request for ${leave.employeeName} approved in full (${totalRequestedDays} days). Deduction: ₹${salaryCutAmount.toLocaleString('en-IN')}`
        );
      } else {
        // Partial
        if (approvedDays <= 0 || approvedDays > totalRequestedDays) {
          throw new Error(`Approved days must be between 0.5 and ${totalRequestedDays}`);
        }
        const approved = await api.approveLeave(leave.id, {
          comment,
          approvedDays: approvedDays,
          approvedStartDate: approvedStartDate || leave.startDate,
          approvedEndDate: approvedEndDate || leave.endDate,
          isHalfDay: isHalfDaySession,
          halfDaySession: isHalfDaySession ? halfDaySession : undefined,
        });
        onSuccess(
          approved,
          `Leave request for ${leave.employeeName} partially approved (${approvedDays} of ${totalRequestedDays} days). Deduction: ₹${salaryCutAmount.toLocaleString('en-IN')}`
        );
      }
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Operation failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  // Quick preset chips for partial approval
  const presetChips: number[] = [];
  if (totalRequestedDays > 0.5) presetChips.push(0.5);
  if (totalRequestedDays >= 1) presetChips.push(1);
  if (totalRequestedDays >= 1.5) presetChips.push(1.5);
  if (totalRequestedDays >= 2) presetChips.push(2);
  if (totalRequestedDays >= 2.5) presetChips.push(2.5);
  if (totalRequestedDays >= 3) presetChips.push(3);
  if (totalRequestedDays >= 3.5) presetChips.push(3.5);
  if (totalRequestedDays >= 4 && !presetChips.includes(4)) presetChips.push(4);

  return (
    <div
      id="leave-approval-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
    >
      <div
        id="leave-approval-modal-card"
        className="w-full max-w-xl bg-[#0f172a] border border-divider-strong/90 rounded-xl shadow-2xl overflow-hidden my-auto text-primary"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#131d31] border-b border-divider">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-950/80 border border-purple-800 flex items-center justify-center text-purple-400">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-primary flex items-center gap-2">
                Leave Request Decision
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950/90 text-purple-300 border border-purple-800/80 font-normal">
                  {leave.employeeId}
                </span>
              </h3>
              <p className="text-[11px] text-subtle">
                {leave.employeeName} &bull; {leave.department} ({leave.employeeRole || 'EMPLOYEE'})
              </p>
            </div>
          </div>
          <button
            id="close-leave-modal-btn"
            type="button"
            onClick={onClose}
            className="text-subtle hover:text-secondary hover:bg-surface-raised p-1.5 rounded-lg transition"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mx-5 mt-4 p-3 bg-rose-950/80 border border-rose-800 rounded-lg text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {/* Employee Request Summary */}
          <div className="p-3.5 bg-surface border border-divider rounded-lg space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-secondary">{leave.leaveType}</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-surface-raised text-muted border border-divider-strong font-mono">
                  {totalRequestedDays} Day(s) Requested
                </span>
                {isOriginalHalfDay && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800">
                    Half-Day ({leave.halfDaySession || '0.5d'})
                  </span>
                )}
              </div>
              <span className="text-[11px] text-subtle font-mono flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-purple-400" />
                {leave.startDate} {leave.startDate !== leave.endDate ? `to ${leave.endDate}` : ''}
              </span>
            </div>

            <div className="text-[11px] bg-[#0d1424] p-2.5 rounded border border-slate-300/80 dark:border-divider/80 text-muted italic flex items-start gap-2">
              <MessageSquare className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
              <span>"{leave.reason}"</span>
            </div>
          </div>

          {/* Decision Mode Tabs */}
          <div>
            <label className="block text-[11px] font-semibold text-muted uppercase tracking-wider mb-2">
              Select Decision Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                id="mode-full-btn"
                onClick={() => setDecisionMode('Full')}
                className={`p-2.5 rounded-lg border text-left flex flex-col transition cursor-pointer ${
                  decisionMode === 'Full'
                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300 shadow-xs'
                    : 'bg-[#0d1424] border-divider text-subtle hover:border-divider-strong hover:text-secondary'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs flex items-center gap-1.5">
                    <CheckCheck className="w-3.5 h-3.5" />
                    Full Approval
                  </span>
                  {decisionMode === 'Full' && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  )}
                </div>
                <span className="text-[10px] text-subtle">
                  Approve all {totalRequestedDays} days as requested
                </span>
              </button>

              <button
                type="button"
                id="mode-partial-btn"
                onClick={() => setDecisionMode('Partial')}
                className={`p-2.5 rounded-lg border text-left flex flex-col transition cursor-pointer ${
                  decisionMode === 'Partial'
                    ? 'bg-purple-950/60 border-purple-500 text-purple-300 shadow-xs'
                    : 'bg-[#0d1424] border-divider text-subtle hover:border-divider-strong hover:text-secondary'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5" />
                    Partial Approval
                  </span>
                  {decisionMode === 'Partial' && (
                    <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse"></span>
                  )}
                </div>
                <span className="text-[10px] text-subtle">
                  Customize approved days (e.g. 2, 2.5 days) & dates
                </span>
              </button>

              <button
                type="button"
                id="mode-reject-btn"
                onClick={() => setDecisionMode('Reject')}
                className={`p-2.5 rounded-lg border text-left flex flex-col transition cursor-pointer ${
                  decisionMode === 'Reject'
                    ? 'bg-rose-950/60 border-rose-500 text-rose-300 shadow-xs'
                    : 'bg-[#0d1424] border-divider text-subtle hover:border-divider-strong hover:text-secondary'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5" />
                    Decline Request
                  </span>
                  {decisionMode === 'Reject' && (
                    <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse"></span>
                  )}
                </div>
                <span className="text-[10px] text-subtle">
                  Decline leave and inform employee
                </span>
              </button>
            </div>
          </div>

          {/* Partial Approval Controls */}
          {decisionMode === 'Partial' && (
            <div className="p-3.5 bg-surface border border-purple-900/60 rounded-lg space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-1.5 border-b border-divider">
                <span className="font-semibold text-purple-300 flex items-center gap-1.5 text-xs">
                  <Sliders className="w-3.5 h-3.5" />
                  Granular Approval Duration & Dates
                </span>
                <span className="text-[10px] text-subtle font-mono">
                  Requested: {totalRequestedDays} Day(s)
                </span>
              </div>

              {/* Stepper and Days selection */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-muted font-medium text-[11px]">
                    Days to Approve:
                  </span>
                  <div className="flex items-center gap-1">
                    {presetChips.map(num => (
                      <button
                        type="button"
                        key={num}
                        onClick={() => handleDaysChange(num)}
                        className={`px-2 py-0.5 text-[10px] rounded font-mono transition cursor-pointer border ${
                          approvedDays === num
                            ? 'bg-purple-600 text-primary-strong border-purple-500 font-bold'
                            : 'bg-surface-raised text-subtle border-divider-strong hover:text-secondary'
                        }`}
                      >
                        {num}d
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDaysChange(approvedDays - 0.5)}
                    disabled={approvedDays <= 0.5}
                    className="px-3 py-1.5 bg-surface-raised hover:bg-surface-elevated disabled:opacity-40 text-secondary rounded border border-divider-strong font-mono font-bold text-sm cursor-pointer"
                  >
                    -0.5
                  </button>

                  <div className="flex-1 relative">
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max={totalRequestedDays}
                      value={approvedDays}
                      onChange={e => handleDaysChange(parseFloat(e.target.value) || 0.5)}
                      className="w-full bg-[#111827] border border-purple-500/80 rounded px-3 py-1.5 text-center font-mono font-bold text-base text-purple-200 focus:outline-none focus:border-purple-400"
                    />
                    <span className="absolute right-3 top-2 text-[10px] text-subtle pointer-events-none">
                      / {totalRequestedDays} max
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDaysChange(approvedDays + 0.5)}
                    disabled={approvedDays >= totalRequestedDays}
                    className="px-3 py-1.5 bg-surface-raised hover:bg-surface-elevated disabled:opacity-40 text-secondary rounded border border-divider-strong font-mono font-bold text-sm cursor-pointer"
                  >
                    +0.5
                  </button>
                </div>
              </div>

              {/* Approved Date Range Customization */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-subtle text-[10px] font-medium mb-1">
                    Approved Start Date
                  </label>
                  <input
                    type="date"
                    value={approvedStartDate}
                    onChange={e => setApprovedStartDate(e.target.value)}
                    className="w-full bg-[#111827] border border-divider-strong rounded px-2.5 py-1.5 text-primary font-mono text-[11px] focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-subtle text-[10px] font-medium mb-1">
                    Approved End Date
                  </label>
                  <input
                    type="date"
                    value={approvedEndDate}
                    onChange={e => setApprovedEndDate(e.target.value)}
                    className="w-full bg-[#111827] border border-divider-strong rounded px-2.5 py-1.5 text-primary font-mono text-[11px] focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Half Day Session selector if applicable */}
              {(approvedDays === 0.5 || String(approvedDays).endsWith('.5')) && (
                <div className="p-2.5 bg-[#0d1424] rounded border border-amber-900/50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-[11px] text-amber-200 font-medium">Half-Day Session Slot:</span>
                  </div>
                  <select
                    value={halfDaySession}
                    onChange={e => setHalfDaySession(e.target.value as any)}
                    className="bg-[#111827] border border-divider-strong text-secondary text-[11px] rounded px-2 py-1 focus:outline-none focus:border-purple-500"
                  >
                    <option value="First Half (Morning)">First Half (Morning)</option>
                    <option value="Second Half (Afternoon)">Second Half (Afternoon)</option>
                  </select>
                </div>
              )}

              {/* Approval Summary Metric */}
              <div className="flex items-center justify-between text-[11px] px-2 py-1.5 rounded bg-[#131a2e] text-muted font-mono border border-divider">
                <span className="text-emerald-400 font-semibold">
                  Approved: {approvedDays} Day(s)
                </span>
                <span className="text-rose-400 font-semibold">
                  Unapproved: {unapprovedDays} Day(s)
                </span>
              </div>
            </div>
          )}

          {/* Real-time Calculated Financial Deduction Impact */}
          {decisionMode !== 'Reject' && (
            <div className="p-3 bg-surface border border-amber-900/40 rounded-lg space-y-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-divider">
                <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5" />
                  Calculated Salary Deduction Impact
                </span>
                <span className="text-[10px] font-mono text-subtle">
                  Daily Rate: {formatINR(dailyRate)}/day
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2 bg-[#0d1322] rounded border border-divider">
                  <span className="text-[10px] text-subtle flex items-center gap-1">
                    <Percent className="w-3 h-3 text-purple-400" />
                    Salary Cut Percentage
                  </span>
                  <span className="text-xs font-mono font-bold text-rose-400 mt-0.5 block">
                    {salaryCutPercentage}%
                  </span>
                </div>

                <div className="p-2 bg-[#0d1322] rounded border border-divider">
                  <span className="text-[10px] text-subtle flex items-center gap-1">
                    <IndianRupee className="w-3 h-3 text-emerald-400" />
                    Calculated Cut Amount
                  </span>
                  <span className="text-xs font-mono font-bold text-amber-300 mt-0.5 block">
                    {formatINR(salaryCutAmount)}
                  </span>
                </div>
              </div>

              <div className="text-[10px] text-subtle flex items-center gap-1.5">
                <Info className="w-3 h-3 text-purple-400 shrink-0" />
                <span>
                  {decisionMode === 'Partial'
                    ? `Deducting ${approvedDays} day(s) from leave balance and updating attendance records for approved dates.`
                    : `Deducting ${totalRequestedDays} day(s) from leave balance and marking attendance.`}
                </span>
              </div>
            </div>
          )}

          {/* Decision Comment Textarea */}
          <div>
            <label className="block text-muted font-medium mb-1 flex items-center gap-1 text-[11px]">
              <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
              Approver Remarks / Employee Notification Message
            </label>
            <textarea
              required
              rows={2}
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Enter remarks explaining the decision..."
              className="w-full bg-[#111827] border border-divider-strong rounded px-3 py-2 text-primary focus:outline-none focus:border-purple-500 resize-none text-xs"
            />
          </div>

          {/* Modal Footer Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-divider">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-surface-raised hover:bg-surface-elevated text-muted rounded border border-divider-strong cursor-pointer text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className={`px-4 py-1.5 font-semibold text-primary-strong rounded border flex items-center gap-1.5 cursor-pointer text-xs transition shadow-xs ${
                decisionMode === 'Full'
                  ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-500'
                  : decisionMode === 'Partial'
                  ? 'bg-purple-600 hover:bg-purple-500 border-purple-500'
                  : 'bg-rose-600 hover:bg-rose-500 border-rose-500'
              }`}
            >
              {processing ? (
                'Processing...'
              ) : decisionMode === 'Full' ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5" />
                  Confirm Full Approval ({totalRequestedDays}d)
                </>
              ) : decisionMode === 'Partial' ? (
                <>
                  <Sliders className="w-3.5 h-3.5" />
                  Confirm Partial Approval ({approvedDays}d)
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5" />
                  Confirm Rejection
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
