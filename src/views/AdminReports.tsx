import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import {
  TrendingUp,
  PieChart as PieIcon,
  BarChart3,
  Calendar,
  Users,
  CreditCard,
  Download,
  FileCheck,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { StatCard } from '../components/StatCard.tsx';
import { formatINR } from '../utils/formatters.ts';

const COLORS = ['#10b981', '#6366f1', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4'];

export const AdminReports: React.FC = () => {
  const [analytics, setAnalytics] = useState<any>({
    summary: {
      totalEmployees: 1,
      presentToday: 1,
      absentToday: 0,
      onLeaveToday: 0,
      pendingLeaves: 0,
      totalPayrollGross: 870000,
      totalPayrollNet: 810000,
      averageSalary: 810000,
    },
    attendanceBreakdown: [
      { status: 'Present', count: 1 },
      { status: 'On Leave', count: 0 },
      { status: 'Absent', count: 0 },
      { status: 'Half-Day', count: 0 },
    ],
    departmentStats: [
      { department: 'Engineering', headcount: 1, totalSalary: 810000, avgSalary: 810000 },
    ],
    monthlyAttendanceTrend: [
      { month: 'Mar', present: 22, leave: 1 },
      { month: 'Apr', present: 21, leave: 2 },
      { month: 'May', present: 23, leave: 0 },
      { month: 'Jun', present: 22, leave: 1 },
      { month: 'Jul', present: 24, leave: 0 },
      { month: 'Aug', present: 22, leave: 1 },
    ],
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const data = await api.getDashboardAnalytics();
        if (data && data.summary) {
          setAnalytics(data);
        }
      } catch (err) {
        console.error('Analytics load note:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const summary = analytics?.summary || {
    totalEmployees: 0,
    presentToday: 0,
    absentToday: 0,
    onLeaveToday: 0,
    pendingLeaves: 0,
    totalPayrollGross: 0,
    totalPayrollNet: 0,
    averageSalary: 0,
  };
  const attendanceBreakdown = analytics?.attendanceBreakdown || [];
  const departmentStats = analytics?.departmentStats || [];
  const monthlyAttendanceTrend = analytics?.monthlyAttendanceTrend || [];

  const handleExportCSV = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Total Employees', summary.totalEmployees],
      ['Present Today', summary.presentToday],
      ['Absent Today', summary.absentToday],
      ['On Leave Today', summary.onLeaveToday],
      ['Pending Leave Requests', summary.pendingLeaves],
      ['Total Annual Payroll Net (INR)', `Rs. ${summary.totalPayrollNet}`],
      ['Monthly Payroll Net (INR)', `Rs. ${Math.round(summary.totalPayrollNet / 12)}`],
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Dayflow_HR_Analytics_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#111726] border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-purple-400" />
            Executive HR Intelligence & Reports (INR)
          </h1>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Statistical breakdown of attendance compliance, time-off patterns, and department expenditures in Indian Rupees.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded border border-purple-500 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
        >
          <Download className="w-3.5 h-3.5" />
          Export Executive CSV
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          title="Workforce Size"
          value={summary.totalEmployees}
          subtitle="Headcount across org"
          icon={Users}
          iconColor="text-purple-400"
          badge={{ text: 'Full-Time', type: 'purple' }}
        />
        <StatCard
          title="Daily Attendance Rate"
          value={`${Math.round((summary.presentToday / Math.max(1, summary.totalEmployees)) * 100)}%`}
          subtitle="Punctuality index"
          icon={Calendar}
          iconColor="text-emerald-400"
          badge={{ text: 'Compliant', type: 'success' }}
        />
        <StatCard
          title="Pending Leave Queue"
          value={summary.pendingLeaves}
          subtitle="Awaiting decision"
          icon={FileCheck}
          iconColor="text-amber-400"
          badge={{ text: `${summary.pendingLeaves} req`, type: summary.pendingLeaves > 0 ? 'warning' : 'neutral' }}
        />
        <StatCard
          title="Monthly Net Payroll"
          value={formatINR(Math.round(summary.totalPayrollNet / 12))}
          subtitle="Total remuneration"
          icon={CreditCard}
          iconColor="text-blue-400"
          badge={{ text: 'INR', type: 'neutral' }}
        />
      </div>

      {/* Row 1: Monthly Attendance Trends & Today's Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Attendance Trend (2 Cols) */}
        <div className="lg:col-span-2 bg-[#111726] border border-slate-800 rounded-lg p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div>
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Attendance Compliance Trend</h3>
              <p className="text-[11px] text-slate-400">Present vs. Absent & Leave days over the past 6 months.</p>
            </div>
            <span className="text-[10px] font-mono text-purple-300 bg-purple-950/80 px-2 py-0.5 rounded border border-purple-800">
              6-Month Rolling
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyAttendanceTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="leaveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '6px', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="present" name="Present Days" stroke="#10b981" fillOpacity={1} fill="url(#presentGrad)" />
                <Area type="monotone" dataKey="leave" name="Leaves & Holidays" stroke="#6366f1" fillOpacity={1} fill="url(#leaveGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Today's Attendance Distribution Pie */}
        <div className="bg-[#111726] border border-slate-800 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-800 mb-2">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Attendance Distribution</h3>
              <p className="text-[11px] text-slate-400">Real-time status breakdown.</p>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={attendanceBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="count"
                    nameKey="status"
                  >
                    {attendanceBreakdown.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '6px', fontSize: '11px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-slate-800">
            {attendanceBreakdown.map((item: any, i: number) => (
              <div key={item.status} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-slate-300 truncate">{item.status}:</span>
                <span className="font-mono font-bold text-slate-100">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Department Headcount & Department Net Payroll */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Headcount by Department */}
        <div className="bg-[#111726] border border-slate-800 rounded-lg p-5">
          <div className="pb-3 border-b border-slate-800 mb-4">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Headcount by Department</h3>
            <p className="text-[11px] text-slate-400">Distribution of workforce across business units.</p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStats} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="department" stroke="#64748b" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '6px', fontSize: '11px' }}
                />
                <Bar dataKey="headcount" name="Employees" fill="#a855f7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Net Payroll Expenditure by Department */}
        <div className="bg-[#111726] border border-slate-800 rounded-lg p-5">
          <div className="pb-3 border-b border-slate-800 mb-4">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Department Net Payroll (Annual INR)</h3>
            <p className="text-[11px] text-slate-400">Net salary investment per business department in Indian Rupees.</p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStats} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="department" stroke="#64748b" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} tickFormatter={v => `₹${(v / 100000).toFixed(1)}L`} />
                <Tooltip
                  formatter={(val: any) => [formatINR(Number(val)), 'Total Net Salary']}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '6px', fontSize: '11px' }}
                />
                <Bar dataKey="totalSalary" name="Annual Net Salary (INR)" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
