import React, { useState, useEffect } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  CalendarCheck,
  FileCheck2,
  DollarSign,
  TrendingUp,
  Search,
  CheckCircle,
  XCircle,
  Eye,
  ExternalLink,
  Shield,
  ArrowRight,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { Employee, AttendanceRecord, LeaveRequest } from '../types.ts';
import { StatCard } from '../components/StatCard.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { LeaveApprovalModal } from '../components/LeaveApprovalModal.tsx';
import { useAuth } from '../context/AuthContext.tsx';

interface AdminDashboardProps {
  onNavigate: (tab: string, employeeId?: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [analytics, setAnalytics] = useState<any>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<LeaveRequest[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Leave Approval Modal
  const [modalLeave, setModalLeave] = useState<LeaveRequest | null>(null);
  const [modalMode, setModalMode] = useState<'Full' | 'Partial' | 'Reject'>('Full');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const todayStr = new Date().toISOString().substring(0, 10);
      const [analyticsData, empData, attData, leaveData] = await Promise.all([
        api.getDashboardAnalytics(),
        api.getEmployees(),
        api.getAllAttendance({ date: todayStr }),
        api.getAllLeaves({ status: 'Pending' }),
      ]);

      setAnalytics(analyticsData);
      setEmployees(empData);
      setTodayAttendance(attData);
      setPendingLeaves(leaveData);
    } catch (err) {
      console.error('Error fetching admin dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const openLeaveModal = (leave: LeaveRequest, mode: 'Full' | 'Partial' | 'Reject') => {
    setModalLeave(leave);
    setModalMode(mode);
    setIsModalOpen(true);
  };

  // Filter employees and leaves based on logged-in role
  const roleScopedEmployees = employees.filter(emp => {
    const isHrEmp = emp.role === 'HR' || emp.jobDetails.department === 'Human Resources';
    return isAdmin ? isHrEmp : !isHrEmp;
  });

  const roleScopedPendingLeaves = pendingLeaves.filter(leave => {
    const isHrLeave = leave.employeeRole === 'HR' || leave.department === 'Human Resources';
    return isAdmin ? isHrLeave : !isHrLeave;
  });

  const totalCompensation = roleScopedEmployees.reduce(
    (sum, e) => sum + (e.salaryDetails?.netSalary || 0),
    0
  );

  const summary = {
    totalEmployees: roleScopedEmployees.length,
    presentToday: todayAttendance.filter(a => {
      const emp = employees.find(e => e.employeeId === a.employeeId);
      const isHr = emp?.role === 'HR' || emp?.jobDetails.department === 'Human Resources';
      const matchRole = isAdmin ? isHr : !isHr;
      return matchRole && (a.status === 'Present' || a.status === 'Half Day');
    }).length,
    absentToday: Math.max(0, roleScopedEmployees.length - todayAttendance.length),
    onLeaveToday: todayAttendance.filter(a => a.status === 'Leave').length,
    pendingLeaves: roleScopedPendingLeaves.length,
    totalPayrollNet: totalCompensation || (isAdmin ? 2100000 : 7500000),
  };

  const filteredEmployees = roleScopedEmployees.filter(emp =>
    emp.personalDetails.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.jobDetails.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#111726] border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Shield className="w-4 h-4 text-purple-400" />
              {isAdmin ? 'System Admin Operations Dashboard' : 'HR Management Operations Dashboard'}
            </h1>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
              isAdmin ? 'bg-rose-950/80 border-rose-800 text-rose-300' : 'bg-blue-950/80 border-blue-800 text-blue-300'
            }`}>
              {isAdmin ? 'Executive Scope: HR Management' : 'Operations Scope: Workforce Management'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {isAdmin
              ? 'Unified Operations Console: Manage HR leadership team, process HR leaves, and audit management payroll.'
              : 'Unified Operations Console: Manage workforce roster, approve employee leaves, and track department attendance.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('employees')}
            className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded border border-purple-500 transition cursor-pointer"
          >
            {isAdmin ? 'Manage HR Staff' : 'Manage Workforce'}
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          id="stat-total-emp"
          title={isAdmin ? 'HR Staff Members' : 'Total Employees'}
          value={summary.totalEmployees}
          subtitle={isAdmin ? 'Human resources leads' : 'Active team members'}
          icon={Users}
          iconColor="text-purple-400"
          badge={{ text: 'Active', type: 'purple' }}
          onClick={() => onNavigate('employees')}
        />
        <StatCard
          id="stat-present-today"
          title="Present Today"
          value={summary.presentToday}
          subtitle="Logged in & on duty"
          icon={UserCheck}
          iconColor="text-emerald-400"
          badge={{ text: `${Math.round((summary.presentToday / Math.max(1, summary.totalEmployees)) * 100)}%`, type: 'success' }}
          onClick={() => onNavigate('attendance')}
        />
        <StatCard
          id="stat-absent-today"
          title="Absent Today"
          value={summary.absentToday}
          subtitle="Unmarked shifts"
          icon={UserX}
          iconColor="text-rose-400"
          badge={{ text: 'Unlogged', type: 'error' }}
          onClick={() => onNavigate('attendance')}
        />
        <StatCard
          id="stat-on-leave"
          title="On Leave"
          value={summary.onLeaveToday}
          subtitle="Approved time off"
          icon={CalendarCheck}
          iconColor="text-indigo-400"
          badge={{ text: 'Approved', type: 'neutral' }}
          onClick={() => onNavigate('leaves')}
        />
        <StatCard
          id="stat-pending-leaves"
          title="Pending Approvals"
          value={summary.pendingLeaves}
          subtitle={isAdmin ? 'HR leaves pending' : 'Employee leaves pending'}
          icon={FileCheck2}
          iconColor="text-amber-400"
          badge={{ text: `${summary.pendingLeaves} req`, type: summary.pendingLeaves > 0 ? 'warning' : 'neutral' }}
          onClick={() => onNavigate('leaves')}
        />
        <StatCard
          id="stat-total-payroll"
          title="Monthly Payroll (INR)"
          value={`₹${Math.round(summary.totalPayrollNet / 12).toLocaleString('en-IN')}`}
          subtitle={`Annual: ₹${(summary.totalPayrollNet / 100000).toFixed(1)}L`}
          icon={DollarSign}
          iconColor="text-emerald-400"
          badge={{ text: 'INR ₹', type: 'success' }}
          onClick={() => onNavigate('payroll')}
        />
      </div>

      {/* Main Grid: Pending Approvals & Quick Today's Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Pending Leave Requests Widget (2 Cols) */}
        <div className="lg:col-span-2 bg-[#111726] border border-slate-800 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  {isAdmin ? 'Pending HR Leave Requests' : 'Pending Employee Leave Requests'} ({roleScopedPendingLeaves.length})
                </h3>
              </div>
              <button
                onClick={() => onNavigate('leaves')}
                className="text-[11px] text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                View all pipeline <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="divide-y divide-slate-800/60 my-2">
              {roleScopedPendingLeaves.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No pending leave applications in your authorization scope.
                </p>
              ) : (
                roleScopedPendingLeaves.map(leave => (
                  <div key={leave.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-200">{leave.employeeName}</span>
                        <span className="text-[10px] font-mono text-slate-400">({leave.employeeId})</span>
                        <StatusBadge status={leave.leaveType} size="sm" />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        <span className="font-mono text-purple-300">{leave.startDate}</span> to{' '}
                        <span className="font-mono text-purple-300">{leave.endDate}</span> &bull;{' '}
                        <strong className="text-slate-300 font-mono">{leave.days} day(s)</strong>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1 italic">
                        "{leave.reason}"
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => openLeaveModal(leave, 'Partial')}
                        className="px-2 py-1 bg-purple-950/80 hover:bg-purple-900 text-purple-200 font-medium rounded text-[11px] border border-purple-800/80 inline-flex items-center gap-1 cursor-pointer transition shadow-xs"
                        title="Approve custom number of days (e.g. 2d, 2.5d) or select exact dates"
                      >
                        <Sliders className="w-3 h-3" />
                        Partial
                      </button>
                      <button
                        onClick={() => openLeaveModal(leave, 'Full')}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded text-[11px] border border-emerald-500 inline-flex items-center gap-1 cursor-pointer transition shadow-xs"
                        title="Full approval"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        onClick={() => openLeaveModal(leave, 'Reject')}
                        className="px-2.5 py-1 bg-rose-950/60 hover:bg-rose-900/80 text-rose-400 font-medium rounded text-[11px] border border-rose-800/80 inline-flex items-center gap-1 cursor-pointer transition"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Today's Attendance Snapshot */}
        <div className="bg-[#111726] border border-slate-800 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Today's Check-Ins</h3>
              </div>
              <button
                onClick={() => onNavigate('attendance')}
                className="text-[11px] text-purple-400 hover:underline cursor-pointer"
              >
                All Logs
              </button>
            </div>

            <div className="space-y-2 mt-3">
              {todayAttendance.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">No check-in logs for today yet.</p>
              ) : (
                todayAttendance.slice(0, 5).map(att => (
                  <div
                    key={att.id}
                    className="p-2.5 bg-[#0a0f1c] border border-slate-800/80 rounded flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-200 block">{att.employeeName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {att.checkIn ? `In: ${att.checkIn}` : 'No Check-In'} &bull; {att.department}
                      </span>
                    </div>
                    <StatusBadge status={att.status} size="sm" />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Workforce Directory Table */}
      <div className="bg-[#111726] border border-slate-800 rounded-lg overflow-hidden">
        <div className="p-4 bg-[#0d1322] border-b border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              {isAdmin ? 'Human Resources Team Directory' : 'Workforce Employee Directory'}
            </h3>
            <p className="text-[11px] text-slate-400">
              {isAdmin
                ? 'Search and monitor Human Resources personnel and executive accounts.'
                : 'Search and manage employee profiles, compensation in INR, and department assignments.'}
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search by name, ID, dept..."
              className="w-full bg-[#111827] border border-slate-700/80 rounded px-2.5 py-1.5 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] text-slate-400 uppercase bg-[#0a0f1c] border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Employee ID</th>
                <th className="py-2.5 px-3">Name</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Designation</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Annual Net Pay (INR)</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No {isAdmin ? 'HR personnel' : 'employees'} matching search criteria.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map(emp => (
                  <tr key={emp.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-2.5 px-3 font-mono font-medium text-purple-300">{emp.employeeId}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <img
                          src={emp.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                          alt={emp.personalDetails.fullName}
                          className="w-6 h-6 rounded-full object-cover border border-slate-700"
                        />
                        <div>
                          <span className="font-semibold text-slate-200 block">{emp.personalDetails.fullName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{emp.personalDetails.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">{emp.jobDetails.department}</td>
                    <td className="py-2.5 px-3 text-slate-400">{emp.jobDetails.designation}</td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={emp.active ? 'Active' : 'Inactive'} size="sm" />
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-emerald-400">
                      ₹{emp.salaryDetails?.netSalary?.toLocaleString('en-IN') || '0'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onNavigate('employees', emp.employeeId)}
                          className="px-2 py-1 text-[11px] font-medium text-purple-300 bg-purple-950/60 hover:bg-purple-900/80 border border-purple-800/60 rounded inline-flex items-center gap-1 cursor-pointer transition"
                        >
                          <Eye className="w-3 h-3" />
                          View Profile
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Leave Approval Modal */}
      {isModalOpen && modalLeave && (
        <LeaveApprovalModal
          isOpen={isModalOpen}
          leave={modalLeave}
          initialMode={modalMode}
          onClose={() => {
            setIsModalOpen(false);
            setModalLeave(null);
          }}
          onSuccess={() => {
            fetchDashboardData();
          }}
        />
      )}
    </div>
  );
};
