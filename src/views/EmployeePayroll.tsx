import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Download,
  FileText,
  DollarSign,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Building,
  AlertCircle,
  Percent,
  IndianRupee,
  Calculator,
  CalendarDays,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import { PayrollRecord, LeaveRequest } from '../types.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { SalarySlipModal } from '../components/SalarySlipModal.tsx';
import { StatCard } from '../components/StatCard.tsx';
import { formatINR } from '../utils/formatters.ts';

export const EmployeePayroll: React.FC = () => {
  const { employee } = useAuth();
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<PayrollRecord | null>(null);
  const [isSlipModalOpen, setIsSlipModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [payData, leaveData] = await Promise.all([
          api.getMyPayroll(),
          api.getMyLeaves(),
        ]);
        setPayrollRecords(payData.records);
        setLeaves(leaveData.leaves || []);
      } catch (err) {
        console.error('Error fetching payroll and leaves:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (!employee) return null;

  const currentSal = employee.salaryDetails;
  const monthlyGross = Math.round(currentSal.grossSalary / 12);
  const monthlyNet = Math.round(currentSal.netSalary / 12);
  const monthlyDeductions = Math.round(currentSal.deductions / 12);
  const dailyRate = Math.round(monthlyGross / 30);

  // Filter approved leaves for current pay cycle (August 2026)
  const currentPayMonth = '2026-08';
  const approvedLeaves = leaves.filter(
    l => l.status === 'Approved' && (l.startDate.startsWith(currentPayMonth) || l.endDate.startsWith(currentPayMonth))
  );

  // Total leave deductions
  const totalApprovedLeaveDays = approvedLeaves.reduce((sum, l) => sum + (l.days || 1), 0);
  const totalLeaveDeductionsAmount = approvedLeaves.reduce(
    (sum, l) => sum + (l.salaryCutAmount ?? Math.round((l.days || 1) * dailyRate)),
    0
  );
  const totalLeaveCutPercent = Number(((totalApprovedLeaveDays / 30) * 100).toFixed(2));

  // Expected Net Salary after leave deduction
  const expectedMonthlyNet = Math.max(0, monthlyNet - totalLeaveDeductionsAmount);

  const handleOpenSlip = (record: PayrollRecord) => {
    // Inject leave deductions and expected net salary into record for modal & PDF
    const enrichedRecord: PayrollRecord = {
      ...record,
      leaveDeductions: totalLeaveDeductionsAmount,
      approvedLeaveDays: totalApprovedLeaveDays,
      expectedNetSalary: expectedMonthlyNet,
    };
    setSelectedRecord(enrichedRecord);
    setIsSlipModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#111726] border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-purple-400" />
            My Compensation, Salary Structure & Leave Deductions
          </h1>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Real-time monthly remuneration breakdown, leave-based salary cut deductions, and expected take-home pay.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 text-xs font-mono font-semibold bg-emerald-950/70 border border-emerald-800 text-emerald-300 rounded">
            Currency: INR (₹)
          </span>
        </div>
      </div>

      {/* Salary Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard
          title="Expected Net Disbursal"
          value={formatINR(expectedMonthlyNet)}
          subtitle={totalLeaveDeductionsAmount > 0 ? `After -${formatINR(totalLeaveDeductionsAmount)} leave cut` : 'No leave cuts this month'}
          icon={CreditCard}
          iconColor="text-emerald-400"
          badge={{
            text: totalLeaveDeductionsAmount > 0 ? `Adjusted` : `Full Net`,
            type: totalLeaveDeductionsAmount > 0 ? 'warning' : 'success',
          }}
        />
        <StatCard
          title="Monthly Base Gross"
          value={formatINR(monthlyGross)}
          subtitle={`Daily Rate: ${formatINR(dailyRate)}/day`}
          icon={CreditCard}
          iconColor="text-purple-400"
          badge={{ text: 'Gross', type: 'purple' }}
        />
        <StatCard
          title="Leave Salary Deductions"
          value={formatINR(totalLeaveDeductionsAmount)}
          subtitle={`${totalApprovedLeaveDays}d approved (${totalLeaveCutPercent}%)`}
          icon={IndianRupee}
          iconColor="text-amber-400"
          badge={{ text: totalLeaveDeductionsAmount > 0 ? `-${totalLeaveCutPercent}%` : '₹0', type: totalLeaveDeductionsAmount > 0 ? 'warning' : 'neutral' }}
        />
        <StatCard
          title="Standard Deductions"
          value={formatINR(monthlyDeductions)}
          subtitle="Statutory TDS + EPF + ESI"
          icon={ShieldCheck}
          iconColor="text-blue-400"
          badge={{ text: 'Statutory', type: 'neutral' }}
        />
      </div>

      {/* Dynamic Leave-Based Salary Adjustments Box */}
      <div className="bg-[#111726] border border-slate-800 rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
          <div>
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Calculator className="w-4 h-4 text-purple-400" />
              Approved Leave Salary Deductions & Expected Net Disbursal ({currentPayMonth})
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Specific dates of approved paid leaves, half days, salary cut percentage, and cut amount.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2.5 py-1 rounded bg-purple-950/70 border border-purple-800 text-purple-300">
              Daily Rate: {formatINR(dailyRate)}
            </span>
          </div>
        </div>

        {approvedLeaves.length === 0 ? (
          <div className="p-4 bg-[#0a0f1c] border border-slate-800/80 rounded text-center text-xs text-slate-400">
            <p>No approved leaves or salary deductions recorded for the current pay period ({currentPayMonth}).</p>
            <p className="text-slate-500 text-[11px] mt-0.5">Your expected take-home salary will be the full standard net amount of {formatINR(monthlyNet)}.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto border border-slate-800 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] text-slate-400 uppercase bg-[#0a0f1c] border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Date(s) of Leave</th>
                    <th className="py-2.5 px-3">Leave Type & Details</th>
                    <th className="py-2.5 px-3">Duration</th>
                    <th className="py-2.5 px-3">Daily Rate</th>
                    <th className="py-2.5 px-3">Salary Cut %</th>
                    <th className="py-2.5 px-3">Amount of Salary Cut</th>
                    <th className="py-2.5 px-3">Approver</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {approvedLeaves.map(leave => {
                    const isHalf = leave.isHalfDay || leave.days === 0.5;
                    const cutPct = leave.salaryCutPercentage ?? Number(((leave.days / 30) * 100).toFixed(2));
                    const cutAmt = leave.salaryCutAmount ?? Math.round(leave.days * dailyRate);

                    return (
                      <tr key={leave.id} className="hover:bg-slate-800/30 transition">
                        <td className="py-2.5 px-3 font-mono font-semibold text-purple-300">
                          {leave.startDate} {leave.startDate !== leave.endDate ? `→ ${leave.endDate}` : ''}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-slate-200 block">{leave.leaveType}</span>
                          {isHalf && (
                            <span className="text-[10px] text-sky-400 font-medium font-mono">
                              {leave.halfDaySession || '0.5 Day (Half Day)'}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold">
                          <span className={isHalf ? 'text-sky-300' : 'text-purple-300'}>
                            {isHalf ? '0.5 Day' : `${leave.days} Day(s)`}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-400">
                          {formatINR(leave.dailyRate || dailyRate)}/day
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-rose-400">
                          -{cutPct}%
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-amber-300">
                          {formatINR(cutAmt)}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-400">
                          {leave.approvedBy || 'HR Admin'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Total Expected Monthly Salary Calculation Summary */}
            <div className="p-4 bg-gradient-to-r from-[#0d1424] via-[#121c33] to-[#0d1424] border border-purple-800/60 rounded-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[11px] text-purple-300 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Monthly Disbursal Calculation Summary ({currentPayMonth})
                </span>
                <div className="flex items-center gap-2 text-xs text-slate-300 flex-wrap">
                  <span>Standard Net: <strong className="text-white font-mono">{formatINR(monthlyNet)}</strong></span>
                  <span>&minus;</span>
                  <span>Leave Deductions: <strong className="text-rose-400 font-mono">-{formatINR(totalLeaveDeductionsAmount)} ({totalLeaveCutPercent}%)</strong></span>
                </div>
              </div>

              <div className="text-right bg-[#090d18] px-4 py-2 rounded-lg border border-purple-900/60">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Total Monthly Salary Expected</span>
                <span className="text-xl font-bold font-mono text-emerald-300 tracking-tight">
                  {formatINR(expectedMonthlyNet)}
                </span>
                <span className="text-[10px] text-slate-400 block">INR Net Take-Home Disbursal</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Detailed Current Salary Structure Table */}
      <div className="bg-[#111726] border border-slate-800 rounded-lg p-5">
        <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4 pb-2 border-b border-slate-800">
          Base Remuneration Structure (FY 2026 – INR)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          {/* Earnings Breakdown */}
          <div className="border border-slate-800 rounded overflow-hidden">
            <div className="px-3 py-2 bg-slate-900 font-semibold text-purple-300 border-b border-slate-800 flex justify-between">
              <span>Earnings Component</span>
              <span>Annual Amount (INR)</span>
            </div>
            <div className="divide-y divide-slate-800/60 p-3 space-y-1.5">
              <div className="flex justify-between py-1">
                <span className="text-slate-300">Basic Salary</span>
                <span className="font-mono text-slate-100 font-medium">{formatINR(currentSal.basicSalary)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-300">House Rent Allowance (HRA)</span>
                <span className="font-mono text-slate-100 font-medium">{formatINR(currentSal.hra)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-300">Special & Transport Allowances</span>
                <span className="font-mono text-slate-100 font-medium">{formatINR(currentSal.allowances)}</span>
              </div>
              <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-slate-100">
                <span className="text-purple-300">Total Annual Gross</span>
                <span className="font-mono text-purple-300">{formatINR(currentSal.grossSalary)}</span>
              </div>
            </div>
          </div>

          {/* Deductions Breakdown */}
          <div className="border border-slate-800 rounded overflow-hidden">
            <div className="px-3 py-2 bg-slate-900 font-semibold text-amber-300 border-b border-slate-800 flex justify-between">
              <span>Standard Statutory Deductions</span>
              <span>Annual Amount (INR)</span>
            </div>
            <div className="divide-y divide-slate-800/60 p-3 space-y-1.5">
              <div className="flex justify-between py-1">
                <span className="text-slate-300">Statutory Income Tax (TDS)</span>
                <span className="font-mono text-slate-100 font-medium">{formatINR(Math.round(currentSal.deductions * 0.6))}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-300">Employee Provident Fund (EPF)</span>
                <span className="font-mono text-slate-100 font-medium">{formatINR(Math.round(currentSal.deductions * 0.3))}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-300">Medical Group Insurance (ESI)</span>
                <span className="font-mono text-slate-100 font-medium">{formatINR(Math.round(currentSal.deductions * 0.1))}</span>
              </div>
              <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-slate-100">
                <span className="text-amber-300">Total Annual Deductions</span>
                <span className="font-mono text-amber-300">{formatINR(currentSal.deductions)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Disbursed Salary Slips History */}
      <div className="bg-[#111726] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-[#0d1322] border-b border-slate-800 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">Historical Salary Slips (INR)</span>
          <span className="text-[11px] text-slate-400 font-mono">{payrollRecords.length} slips on file</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] text-slate-400 uppercase bg-[#0a0f1c] border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Pay Period</th>
                <th className="py-2.5 px-3">Gross Amount</th>
                <th className="py-2.5 px-3">Deductions</th>
                <th className="py-2.5 px-3">Net Take-Home</th>
                <th className="py-2.5 px-3">Payment Date</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Loading salary history...
                  </td>
                </tr>
              ) : payrollRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No historical salary slips found.
                  </td>
                </tr>
              ) : (
                payrollRecords.map(rec => (
                  <tr key={rec.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-2.5 px-3 font-mono font-semibold text-purple-300">{rec.payPeriod}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-300">{formatINR(Math.round(rec.grossSalary / 12))}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-300">{formatINR(Math.round(rec.deductions / 12))}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-400">{formatINR(Math.round(rec.netSalary / 12))}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-400">{rec.paymentDate || 'End of Month'}</td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={rec.status} size="sm" />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => handleOpenSlip(rec)}
                        className="px-2.5 py-1 text-[11px] font-medium text-white bg-purple-600 hover:bg-purple-500 border border-purple-500 rounded inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition"
                      >
                        <FileText className="w-3 h-3" />
                        View Salary Slip
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Salary Slip Modal */}
      {selectedRecord && (
        <SalarySlipModal
          isOpen={isSlipModalOpen}
          onClose={() => setIsSlipModalOpen(false)}
          record={selectedRecord}
          employee={employee}
        />
      )}
    </div>
  );
};
