import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  CheckCircle2,
  Calendar,
  AlertCircle,
  X,
  MessageSquare,
  ShieldCheck,
  Lock,
  Percent,
  IndianRupee,
  CalendarDays,
  Calculator,
  Info,
  Sliders,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { LeaveRequest } from '../types.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { StatCard } from '../components/StatCard.tsx';
import { LeaveCalendar } from '../components/LeaveCalendar.tsx';
import { LeaveApprovalModal } from '../components/LeaveApprovalModal.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { formatINR } from '../utils/formatters.ts';

export const AdminLeaves: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'calendar' | 'table'>('calendar');

  // Filters
  const [searchEmployee, setSearchEmployee] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  // Modal for Approval / Rejection
  const [selectedLeave, setSelectedLeave] = useState<LeaveRequest | null>(null);
  const [modalMode, setModalMode] = useState<'Full' | 'Partial' | 'Reject'>('Full');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const data = await api.getAllLeaves();
      setLeaves(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const openActionModal = (leave: LeaveRequest, mode: 'Full' | 'Partial' | 'Reject') => {
    setSelectedLeave(leave);
    setModalMode(mode);
    setIsModalOpen(true);
  };

  // Filter leaves based on user's authorized scope
  // Admin -> HR leaves (department === 'Human Resources' or employeeRole === 'HR')
  // HR -> Employee leaves (department !== 'Human Resources' and employeeRole !== 'HR')
  const visibleLeaves = leaves.filter(l => {
    const isHrLeave = l.employeeRole === 'HR' || l.department === 'Human Resources';
    if (isAdmin) {
      return isHrLeave;
    } else {
      return !isHrLeave;
    }
  });

  const filteredLeaves = visibleLeaves.filter(l => {
    const matchesEmp =
      l.employeeName.toLowerCase().includes(searchEmployee.toLowerCase()) ||
      l.employeeId.toLowerCase().includes(searchEmployee.toLowerCase()) ||
      l.department.toLowerCase().includes(searchEmployee.toLowerCase());
    const matchesStatus = statusFilter === 'All' || l.status === statusFilter;
    const matchesType =
      typeFilter === 'All'
        ? true
        : typeFilter === 'Half Day'
        ? l.isHalfDay || l.days === 0.5
        : l.leaveType === typeFilter;
    return matchesEmp && matchesStatus && matchesType;
  });

  const pendingCount = visibleLeaves.filter(l => l.status === 'Pending').length;
  const approvedCount = visibleLeaves.filter(l => l.status === 'Approved').length;
  const rejectedCount = visibleLeaves.filter(l => l.status === 'Rejected').length;

  // Monthly deduction total across all visible leaves in August 2026
  const totalApprovedLeaveDeductions = visibleLeaves
    .filter(l => l.status === 'Approved')
    .reduce((sum, l) => sum + (l.salaryCutAmount || Math.round((l.days || 1) * (l.dailyRate || 2500))), 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#111726] border border-divider rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold text-primary uppercase tracking-wider flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-purple-400" />
              {isAdmin ? 'HR Team Leave Approvals & Executive Review' : 'Employee Leave Approvals Pipeline'}
            </h1>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
              isAdmin ? 'bg-rose-950/80 border-rose-800 text-rose-300' : 'bg-blue-950/80 border-blue-800 text-blue-300'
            }`}>
              {isAdmin ? 'Admin Authority: HR Leaves Only' : 'HR Authority: Employee Leaves Only'}
            </span>
          </div>
          <p className="text-[11px] text-subtle mt-0.5">
            {isAdmin
              ? 'Executive Admin Review: Sole approval authority for Human Resources managers and leadership staff.'
              : 'HR Department Review: Review and approve full-day/half-day leaves for the organization workforce.'}
          </p>
        </div>

        {/* Tab View Selector */}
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
            Calendar Grid
          </button>
          <button
            onClick={() => setActiveTab('table')}
            className={`px-3 py-1 rounded font-medium transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'table'
                ? 'bg-purple-600 text-primary-strong shadow-xs'
                : 'text-subtle hover:text-secondary'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Approvals Table ({pendingCount} pending)
          </button>
        </div>
      </div>

      {/* Role Policy Banner */}
      <div className="p-3 bg-purple-950/30 border border-purple-800/40 rounded-lg text-xs flex items-start gap-2.5 text-purple-200">
        <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
        <div className="text-[11px] leading-relaxed">
          {isAdmin ? (
            <span>
              <strong className="text-primary-strong">Approval Jurisdiction:</strong> As System Admin, you approve or reject leaves for <strong>HR personnel only</strong>. Salary cut percentages and amounts are calculated in real-time based on employee CTC.
            </span>
          ) : (
            <span>
              <strong className="text-primary-strong">Approval Jurisdiction:</strong> As HR Manager, you review and decide on leave requests for <strong>regular employees</strong>. Leave requests submitted by HR staff are routed to System Admin for executive sign-off.
            </span>
          )}
        </div>
      </div>

      {/* Status banner */}
      {statusMsg && (
        <div
          className={`p-3 rounded border text-xs flex items-center justify-between ${
            statusMsg.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-800 text-emerald-300'
              : 'bg-rose-950/70 border-rose-800 text-rose-300'
          }`}
        >
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="text-subtle hover:text-primary-strong text-[10px]">
            Dismiss
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <StatCard
          title="Pending Approvals"
          value={pendingCount}
          subtitle="Awaiting decision"
          icon={Clock}
          iconColor="text-amber-400"
          badge={{ text: `${pendingCount} req`, type: pendingCount > 0 ? 'warning' : 'neutral' }}
        />
        <StatCard
          title="Approved Leaves"
          value={approvedCount}
          subtitle="Active & completed"
          icon={CheckCircle}
          iconColor="text-emerald-400"
          badge={{ text: 'Approved', type: 'success' }}
        />
        <StatCard
          title="Total Leave Deductions"
          value={formatINR(totalApprovedLeaveDeductions)}
          subtitle="Approved leave salary cuts"
          icon={IndianRupee}
          iconColor="text-amber-400"
          badge={{ text: 'Payroll Impact', type: 'warning' }}
        />
        <StatCard
          title="Total Applications"
          value={visibleLeaves.length}
          subtitle="FY26 Total recorded"
          icon={Calendar}
          iconColor="text-purple-400"
          badge={{ text: 'Logs', type: 'purple' }}
        />
      </div>

      {/* Main View: Calendar or Table */}
      {activeTab === 'calendar' ? (
        <LeaveCalendar
          leaves={visibleLeaves}
          title={isAdmin ? 'HR Staff Leave Schedule Calendar' : 'Company Employee Leave Schedule Calendar'}
          subtitle="Color-coded leave approvals, half days, pending reviews, and salary deductions."
          showEmployeeName={true}
          onSelectLeave={leave => {
            if (leave.status === 'Pending') {
              openActionModal(leave, 'Full');
            }
          }}
        />
      ) : (
        <div className="space-y-4">
          {/* Filters Toolbar */}
          <div className="p-3 bg-[#111726] border border-divider rounded-lg grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchEmployee}
                onChange={e => setSearchEmployee(e.target.value)}
                placeholder="Search employee, ID, dept..."
                className="w-full bg-surface border border-divider-strong/80 rounded px-2.5 py-1.5 pl-8 text-xs text-primary placeholder-slate-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="w-full bg-surface border border-divider-strong/80 rounded px-2.5 py-1.5 text-xs text-primary focus:outline-none focus:border-purple-500"
              >
                <option value="All">All Request Statuses</option>
                <option value="Pending">Pending Review</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <select
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
                className="w-full bg-surface border border-divider-strong/80 rounded px-2.5 py-1.5 text-xs text-primary focus:outline-none focus:border-purple-500"
              >
                <option value="All">All Leave Types</option>
                <option value="Paid Leave">Paid Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Unpaid Leave">Unpaid Leave</option>
                <option value="Half Day">Half Day (0.5d)</option>
              </select>
            </div>
          </div>

          {/* Leave Requests Table */}
          <div className="bg-[#111726] border border-divider rounded-lg overflow-hidden">
            <div className="px-4 py-3 bg-[#0d1322] border-b border-divider flex items-center justify-between">
              <span className="text-xs font-bold text-secondary uppercase tracking-wider">
                Leave Applications Pipeline ({filteredLeaves.length})
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] text-subtle uppercase bg-surface border-b border-divider">
                  <tr>
                    <th className="py-2.5 px-3">Employee</th>
                    <th className="py-2.5 px-3">Leave Type</th>
                    <th className="py-2.5 px-3">Duration</th>
                    <th className="py-2.5 px-3">Salary Cut Impact</th>
                    <th className="py-2.5 px-3">Reason</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Approver Notes</th>
                    <th className="py-2.5 px-3 text-right">Review Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">
                        Loading leave applications...
                      </td>
                    </tr>
                  ) : filteredLeaves.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">
                        No leave applications found.
                      </td>
                    </tr>
                  ) : (
                    filteredLeaves.map(leave => {
                      const isHalf = leave.isHalfDay || leave.days === 0.5;
                      const cutPct = leave.salaryCutPercentage ?? Number(((leave.days / 30) * 100).toFixed(2));
                      const cutAmt = leave.salaryCutAmount ?? Math.round(leave.days * (leave.dailyRate || 2500));

                      return (
                        <tr key={leave.id} className="hover:bg-surface-raised/30 transition">
                          <td className="py-2.5 px-3">
                            <div>
                              <span className="font-semibold text-secondary block">{leave.employeeName}</span>
                              <span className="text-[10px] font-mono text-purple-300">
                                {leave.employeeId} &bull; {leave.department}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-secondary block">{leave.leaveType}</span>
                            {isHalf && (
                              <span className="text-[10px] text-sky-400 font-medium font-mono">
                                {leave.halfDaySession || '0.5d Half Day'}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-subtle">
                            <div>{leave.startDate} {leave.startDate !== leave.endDate ? `→ ${leave.endDate}` : ''}</div>
                            <span className={`text-[10px] font-bold ${isHalf ? 'text-sky-300' : 'text-purple-300'}`}>
                              {isHalf ? '0.5d (Half Day)' : `${leave.days}d (Full Day)`}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-col font-mono text-[11px]">
                              <span className="text-rose-400 font-bold">-{cutPct}%</span>
                              <span className="text-subtle text-[10px]">{formatINR(cutAmt)}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-muted max-w-xs truncate" title={leave.reason}>
                            {leave.reason}
                          </td>
                          <td className="py-2.5 px-3">
                            <StatusBadge status={leave.status} size="sm" />
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-subtle">
                            {leave.adminComment ? (
                              <span>
                                {leave.adminComment} {leave.approvedBy ? `(${leave.approvedBy})` : ''}
                              </span>
                            ) : (
                              <span className="text-slate-600">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {leave.status === 'Pending' ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => openActionModal(leave, 'Partial')}
                                  className="px-2.5 py-1 text-[11px] font-medium text-purple-300 bg-purple-950/80 hover:bg-purple-900 border border-purple-800 rounded inline-flex items-center gap-1 cursor-pointer transition shadow-xs"
                                  title="Choose exact days (e.g. 2d, 2.5d) and dates to approve"
                                >
                                  <Sliders className="w-3 h-3" />
                                  Partial / Custom
                                </button>
                                <button
                                  onClick={() => openActionModal(leave, 'Full')}
                                  className="px-2.5 py-1 text-[11px] font-medium text-primary-strong bg-emerald-600 hover:bg-emerald-500 border border-emerald-500 rounded inline-flex items-center gap-1 cursor-pointer transition shadow-xs"
                                  title="Approve 100% of requested days"
                                >
                                  <CheckCircle className="w-3 h-3" />
                                  Full Approve
                                </button>
                                <button
                                  onClick={() => openActionModal(leave, 'Reject')}
                                  className="px-2.5 py-1 text-[11px] font-medium text-rose-400 bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800/80 rounded inline-flex items-center gap-1 cursor-pointer transition"
                                  title="Reject request"
                                >
                                  <XCircle className="w-3 h-3" />
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-500 font-mono">Processed</span>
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
        </div>
      )}

      {/* Leave Approval Modal (Full, Partial & Reject with Granular Dates/Days & Salary Recalculations) */}
      {isModalOpen && selectedLeave && (
        <LeaveApprovalModal
          isOpen={isModalOpen}
          leave={selectedLeave}
          initialMode={modalMode}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedLeave(null);
          }}
          onSuccess={(updated, msg) => {
            fetchLeaves();
            setStatusMsg({ text: msg, type: 'success' });
            setTimeout(() => setStatusMsg(null), 5000);
          }}
        />
      )}
    </div>
  );
};

