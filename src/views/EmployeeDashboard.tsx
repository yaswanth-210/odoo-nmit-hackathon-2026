import React, { useState, useEffect } from 'react';
import {
  Clock,
  LogIn,
  LogOut,
  Calendar,
  CreditCard,
  User,
  CheckCircle2,
  AlertCircle,
  FileCheck2,
  CalendarDays,
  DollarSign,
  Briefcase,
  Building,
  Mail,
  Phone,
  Sparkles,
  ShieldCheck,
  UserCheck,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import { AttendanceRecord, LeaveRequest, PayrollRecord, AppNotification } from '../types.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { StatCard } from '../components/StatCard.tsx';
import { formatINR } from '../utils/formatters.ts';

interface EmployeeDashboardProps {
  onNavigate: (tab: string) => void;
}

export const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({ onNavigate }) => {
  const { user, employee, refreshUser } = useAuth();
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord | null>(null);
  const [recentAttendance, setRecentAttendance] = useState<AttendanceRecord[]>([]);
  const [recentLeaves, setRecentLeaves] = useState<LeaveRequest[]>([]);
  const [leaveBalance, setLeaveBalance] = useState<{ paid: number; sick: number; unpaidUsed: number }>({
    paid: 18,
    sick: 9,
    unpaidUsed: 0,
  });
  const [recentNotifications, setRecentNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Live timer for today
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const loadDashboardData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [attData, leaveData, notifData] = await Promise.all([
        api.getMyAttendance(),
        api.getMyLeaves(),
        api.getNotifications(),
      ]);

      setTodayAttendance(attData.today);
      setRecentAttendance(attData.records.slice(0, 5));
      setRecentLeaves(leaveData.leaves.slice(0, 3));
      if (leaveData.balance) {
        setLeaveBalance(leaveData.balance);
      }
      setRecentNotifications(notifData.notifications.slice(0, 4));
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const handleCheckIn = async () => {
    setActionLoading(true);
    setStatusMessage(null);
    try {
      const res = await api.checkIn();
      setTodayAttendance(res.record);
      setStatusMessage({ text: res.message || 'Check-in recorded successfully.', type: 'success' });
      loadDashboardData();
      refreshUser();
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'Check-in failed.', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    setStatusMessage(null);
    try {
      const res = await api.checkOut();
      setTodayAttendance(res.record);
      setStatusMessage({ text: res.message || 'Check-out recorded successfully.', type: 'success' });
      loadDashboardData();
      refreshUser();
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'Check-out failed.', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  if (!user || !employee) {
    return (
      <div className="p-8 text-center text-subtle">
        Loading employee dashboard...
      </div>
    );
  }

  const isCheckedIn = !!todayAttendance?.checkIn;
  const isCheckedOut = !!todayAttendance?.checkOut;
  const todayDateFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="space-y-5">
      {/* Status banner */}
      {statusMessage && (
        <div
          id="dashboard-status-banner"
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
          <button
            onClick={() => setStatusMessage(null)}
            className="text-subtle hover:text-primary-strong text-[11px]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Profile summary card */}
      <div
        id="employee-profile-summary"
        className="p-4 sm:p-5 bg-[#111726] border border-divider rounded-lg shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <img
            src={employee.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
            alt={employee.personalDetails.fullName}
            className="w-14 h-14 rounded-md object-cover border border-divider-strong shrink-0"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-primary">{employee.personalDetails.fullName}</h2>
              <span className="px-2 py-0.5 text-[10px] font-mono font-medium bg-purple-950/80 border border-purple-800 text-purple-300 rounded">
                {employee.employeeId}
              </span>
              <StatusBadge status={employee.active ? 'Active' : 'Inactive'} size="sm" />
            </div>
            <p className="text-xs text-muted font-medium mt-0.5">
              {employee.jobDetails.designation} &bull; <span className="text-subtle">{employee.jobDetails.department}</span>
            </p>
            <div className="flex items-center gap-3 text-[11px] text-subtle mt-1.5 flex-wrap">
              <span className="flex items-center gap-1">
                <Briefcase className="w-3 h-3 text-slate-500" />
                {employee.jobDetails.employmentType}
              </span>
              <span>&bull;</span>
              <span>Joined: {employee.jobDetails.joiningDate}</span>
              <span>&bull;</span>
              <span>Shift: {employee.jobDetails.shift || 'General'}</span>
            </div>
          </div>
        </div>

        {/* Quick buttons */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            id="btn-quick-apply-leave"
            onClick={() => onNavigate('leave')}
            className="flex-1 md:flex-initial px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-primary-strong text-xs font-medium rounded border border-purple-500 transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            Apply Leave
          </button>
          <button
            id="btn-quick-view-profile"
            onClick={() => onNavigate('profile')}
            className="flex-1 md:flex-initial px-3 py-1.5 bg-surface-raised hover:bg-surface-elevated text-secondary text-xs font-medium rounded border border-divider-strong transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <User className="w-3.5 h-3.5" />
            My Profile
          </button>
        </div>
      </div>

      {/* Main Grid: Today's Attendance widget + Balance Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Cols: Today's Attendance & Clock Card */}
        <div className="lg:col-span-2 bg-[#111726] border border-divider rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-300/80 dark:border-divider/80">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-purple-400" />
                <h3 className="text-xs font-bold text-secondary uppercase tracking-wider">Today's Attendance Control</h3>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-subtle">{todayDateFormatted}</span>
                <span className="text-xs font-mono font-bold text-purple-300 ml-2">{currentTime}</span>
              </div>
            </div>

            {/* Attendance state cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
              <div className="p-3 bg-surface border border-slate-300/80 dark:border-divider/80 rounded">
                <span className="text-[10px] text-subtle uppercase tracking-wider block">Status</span>
                <div className="mt-1">
                  {todayAttendance?.status ? (
                    <StatusBadge status={todayAttendance.status} size="sm" />
                  ) : (
                    <span className="text-xs font-medium text-slate-500">Not Marked</span>
                  )}
                </div>
              </div>

              <div className="p-3 bg-surface border border-slate-300/80 dark:border-divider/80 rounded">
                <span className="text-[10px] text-subtle uppercase tracking-wider block">Check-In</span>
                <span className="text-xs font-mono font-semibold text-primary mt-1 block">
                  {todayAttendance?.checkIn || '--:--:--'}
                </span>
              </div>

              <div className="p-3 bg-surface border border-slate-300/80 dark:border-divider/80 rounded">
                <span className="text-[10px] text-subtle uppercase tracking-wider block">Check-Out</span>
                <span className="text-xs font-mono font-semibold text-primary mt-1 block">
                  {todayAttendance?.checkOut || '--:--:--'}
                </span>
              </div>

              <div className="p-3 bg-surface border border-slate-300/80 dark:border-divider/80 rounded">
                <span className="text-[10px] text-subtle uppercase tracking-wider block">Duration</span>
                <span className="text-xs font-mono font-semibold text-purple-300 mt-1 block">
                  {todayAttendance?.workHours ? `${todayAttendance.workHours} hrs` : isCheckedIn && !isCheckedOut ? 'In progress' : '0.00 hrs'}
                </span>
              </div>
            </div>
          </div>

          {/* Action buttons with strict validation safeguards */}
          <div className="pt-3 border-t border-divider flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-[11px] text-subtle">
              {isCheckedOut ? (
                <span className="text-emerald-400 flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Shift completed for today ({todayAttendance?.workHours} hours).
                </span>
              ) : isCheckedIn ? (
                <span className="text-amber-400 flex items-center gap-1 font-medium">
                  <Clock className="w-3.5 h-3.5 animate-spin" /> Shift active. Remember to check out at the end of the day.
                </span>
              ) : (
                <span>Please check in to record your daily attendance timestamp.</span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Check In Button */}
              <button
                id="btn-attendance-checkin"
                onClick={handleCheckIn}
                disabled={actionLoading || isCheckedIn}
                className={`px-4 py-2 text-xs font-semibold rounded border transition flex items-center justify-center gap-1.5 flex-1 sm:flex-initial cursor-pointer ${
                  isCheckedIn
                    ? 'bg-background text-slate-600 border-divider cursor-not-allowed opacity-60'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-primary-strong border-emerald-500 shadow-xs'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                {isCheckedIn ? 'Checked In' : 'Check In Now'}
              </button>

              {/* Check Out Button */}
              <button
                id="btn-attendance-checkout"
                onClick={handleCheckOut}
                disabled={actionLoading || !isCheckedIn || isCheckedOut}
                className={`px-4 py-2 text-xs font-semibold rounded border transition flex items-center justify-center gap-1.5 flex-1 sm:flex-initial cursor-pointer ${
                  !isCheckedIn || isCheckedOut
                    ? 'bg-background text-slate-600 border-divider cursor-not-allowed opacity-60'
                    : 'bg-rose-600 hover:bg-rose-500 text-primary-strong border-rose-500 shadow-xs'
                }`}
              >
                <LogOut className="w-3.5 h-3.5" />
                {isCheckedOut ? 'Checked Out' : 'Check Out Now'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Col: Quick Balance & Summary Cards */}
        <div className="space-y-3">
          <StatCard
            id="card-paid-leave-bal"
            title="Available Paid Leave"
            value={`${leaveBalance.paid} Days`}
            subtitle="Annual allocation for FY26"
            icon={CalendarDays}
            iconColor="text-purple-400"
            badge={{ text: 'Available', type: 'purple' }}
            onClick={() => onNavigate('leave')}
          />
          <StatCard
            id="card-sick-leave-bal"
            title="Available Sick Leave"
            value={`${leaveBalance.sick} Days`}
            subtitle="Medical and health coverage"
            icon={FileCheck2}
            iconColor="text-blue-400"
            badge={{ text: 'Active', type: 'neutral' }}
            onClick={() => onNavigate('leave')}
          />
          <StatCard
            id="card-monthly-net-sal"
            title="Monthly Take-Home Pay"
            value={formatINR(Math.round(employee.salaryDetails.netSalary / 12))}
            subtitle={`Annual Net: ${formatINR(employee.salaryDetails.netSalary)}`}
            icon={DollarSign}
            iconColor="text-emerald-400"
            badge={{ text: 'Processed', type: 'success' }}
            onClick={() => onNavigate('payroll')}
          />
        </div>
      </div>

      {/* Assigned HR & Admin Management Oversight Banner */}
      <div className="p-4 bg-[#111726] border border-purple-900/60 rounded-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-950/90 border border-purple-800 flex items-center justify-center text-purple-400 shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-secondary uppercase tracking-wider">
                Assigned Human Resources & Administrative Oversight
              </h3>
              <span className="text-[10px] bg-purple-950 text-purple-300 px-2 py-0.5 rounded border border-purple-800 font-mono">
                Direct Supervision
              </span>
            </div>
            <p className="text-[11px] text-subtle mt-0.5">
              Your leave applications, attendance disputes, and profile updates are reviewed and processed by your designated HR.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs w-full md:w-auto">
          {/* Managing HR specialist */}
          <div className="p-2.5 bg-surface border border-divider rounded flex-1 md:flex-initial min-w-[200px]">
            <span className="text-[10px] text-slate-500 uppercase block font-semibold">Managing HR Specialist</span>
            <span className="font-bold text-purple-300 block text-xs mt-0.5">
              {employee.managedBy?.name || 'Sneha Patel (HR Manager)'}
            </span>
            <span className="text-[10px] text-subtle font-mono">{employee.managedBy?.email || 'hr@company.com'}</span>
          </div>

          {/* Provisioned / Admin */}
          <div className="p-2.5 bg-surface border border-divider rounded flex-1 md:flex-initial min-w-[200px]">
            <span className="text-[10px] text-slate-500 uppercase block font-semibold">Authorized By Admin</span>
            <span className="font-bold text-secondary block text-xs mt-0.5">
              {employee.createdBy?.name || 'System Executive Administrator'}
            </span>
            <span className="text-[10px] text-subtle font-mono">{employee.createdBy?.email || 'admin@dayflow.internal'}</span>
          </div>
        </div>
      </div>

      {/* Secondary Row: Quick Actions & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Quick Actions Grid */}
        <div className="bg-[#111726] border border-divider rounded-lg p-5">
          <h3 className="text-xs font-bold text-secondary uppercase tracking-wider mb-3">Quick Shortcuts</h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onNavigate('profile')}
              className="p-3 bg-surface hover:bg-[#141d30] border border-divider rounded text-left transition flex flex-col justify-between cursor-pointer group"
            >
              <User className="w-4 h-4 text-purple-400 mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <span className="text-xs font-semibold text-secondary block">View Profile</span>
                <span className="text-[10px] text-slate-500">Personal, Job & Docs</span>
              </div>
            </button>

            <button
              onClick={() => onNavigate('leave')}
              className="p-3 bg-surface hover:bg-[#141d30] border border-divider rounded text-left transition flex flex-col justify-between cursor-pointer group"
            >
              <Calendar className="w-4 h-4 text-indigo-400 mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <span className="text-xs font-semibold text-secondary block">Apply Leave</span>
                <span className="text-[10px] text-slate-500">Time off & status</span>
              </div>
            </button>

            <button
              onClick={() => onNavigate('attendance')}
              className="p-3 bg-surface hover:bg-[#141d30] border border-divider rounded text-left transition flex flex-col justify-between cursor-pointer group"
            >
              <CalendarDays className="w-4 h-4 text-blue-400 mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <span className="text-xs font-semibold text-secondary block">Attendance History</span>
                <span className="text-[10px] text-slate-500">Monthly breakdown</span>
              </div>
            </button>

            <button
              onClick={() => onNavigate('payroll')}
              className="p-3 bg-surface hover:bg-[#141d30] border border-divider rounded text-left transition flex flex-col justify-between cursor-pointer group"
            >
              <CreditCard className="w-4 h-4 text-emerald-400 mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <span className="text-xs font-semibold text-secondary block">View Payroll</span>
                <span className="text-[10px] text-slate-500">Salary slips & CTC</span>
              </div>
            </button>

            <button
              onClick={() => onNavigate('tokens')}
              className="p-3 bg-[#0a0f1c] hover:bg-[#141d30] border border-purple-900/40 rounded text-left transition flex flex-col justify-between cursor-pointer group col-span-2"
            >
              <Ticket className="w-4 h-4 text-purple-400 mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <span className="text-xs font-semibold text-purple-200 block">Raise Token / Company Claims</span>
                <span className="text-[10px] text-slate-400">Laptop repairs, salary advance & expense claims</span>
              </div>
            </button>
          </div>
        </div>

        {/* Recent Attendance History Table */}
        <div className="bg-[#111726] border border-divider rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-secondary uppercase tracking-wider">Recent Attendance</h3>
            <button
              onClick={() => onNavigate('attendance')}
              className="text-[11px] text-purple-400 hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] text-subtle uppercase bg-surface border-b border-divider">
                <tr>
                  <th className="py-2 px-2">Date</th>
                  <th className="py-2 px-2">In / Out</th>
                  <th className="py-2 px-2">Hrs</th>
                  <th className="py-2 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {recentAttendance.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-slate-500">
                      No attendance records found.
                    </td>
                  </tr>
                ) : (
                  recentAttendance.map(att => (
                    <tr key={att.id} className="hover:bg-surface-raised/30">
                      <td className="py-2 px-2 font-mono text-muted">{att.date}</td>
                      <td className="py-2 px-2 text-[11px] text-subtle font-mono">
                        {att.checkIn ? att.checkIn.substring(0, 5) : '--:--'} - {att.checkOut ? att.checkOut.substring(0, 5) : '--:--'}
                      </td>
                      <td className="py-2 px-2 font-mono text-secondary">{att.workHours}h</td>
                      <td className="py-2 px-2">
                        <StatusBadge status={att.status} size="sm" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Leave Requests & Activity */}
        <div className="bg-[#111726] border border-divider rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-secondary uppercase tracking-wider">Leave Applications</h3>
              <button
                onClick={() => onNavigate('leave')}
                className="text-[11px] text-purple-400 hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>

            <div className="space-y-2">
              {recentLeaves.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">No recent leave requests.</p>
              ) : (
                recentLeaves.map(l => (
                  <div
                    key={l.id}
                    className="p-2.5 bg-surface border border-slate-300/80 dark:border-divider/80 rounded flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-secondary">{l.leaveType}</span>
                        <span className="text-[10px] text-subtle font-mono">({l.days}d)</span>
                      </div>
                      <p className="text-[10px] text-subtle mt-0.5">
                        {l.startDate} &rarr; {l.endDate}
                      </p>
                    </div>
                    <StatusBadge status={l.status} size="sm" />
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-300/80 dark:border-divider/80">
            <span className="text-[10px] text-subtle font-semibold uppercase block mb-1.5">Recent Notifications</span>
            <div className="space-y-1">
              {recentNotifications.slice(0, 2).map(n => (
                <div key={n.id} className="text-[11px] text-muted truncate">
                  &bull; <span className="font-medium text-purple-300">{n.title}:</span> {n.message}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
