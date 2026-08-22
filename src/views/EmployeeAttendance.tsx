import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  CalendarDays,
  Percent,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import { AttendanceRecord } from '../types.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { StatCard } from '../components/StatCard.tsx';

export const EmployeeAttendance: React.FC = () => {
  const { user } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState('2026-08');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAttendance = async (month: string) => {
    setLoading(true);
    try {
      const res = await api.getMyAttendance({ month });
      setRecords(res.records);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance(selectedMonth);
  }, [selectedMonth]);

  const handlePrevMonth = () => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const date = new Date(year, month - 2, 1);
    const prev = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    setSelectedMonth(prev);
  };

  const handleNextMonth = () => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const date = new Date(year, month, 1);
    const next = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    setSelectedMonth(next);
  };

  // Compute metrics
  const totalDays = records.length;
  const presentCount = records.filter(r => r.status === 'Present').length;
  const halfDayCount = records.filter(r => r.status === 'Half Day').length;
  const leaveCount = records.filter(r => r.status === 'Leave').length;
  const absentCount = records.filter(r => r.status === 'Absent').length;

  const totalEffectiveDays = presentCount + halfDayCount * 0.5 + leaveCount;
  const attendanceRate = totalDays > 0 ? Math.round((totalEffectiveDays / totalDays) * 100) : 100;

  return (
    <div className="space-y-5">
      {/* Header with Month Navigator */}
      <div className="bg-[#111726] border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-purple-400" />
            My Attendance & Timesheet
          </h1>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Personal attendance log, check-in timestamps, and monthly work statistics.
          </p>
        </div>

        {/* Month Picker Controls */}
        <div className="flex items-center gap-2 bg-[#0a0f1c] border border-slate-800 rounded px-2 py-1">
          <button
            id="btn-prev-month"
            onClick={handlePrevMonth}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="text-xs font-mono font-bold text-purple-300 px-2 min-w-[90px] text-center">
            {new Date(selectedMonth + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>

          <button
            id="btn-next-month"
            onClick={handleNextMonth}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatCard
          title="Logged Days"
          value={totalDays}
          subtitle={`Month: ${selectedMonth}`}
          icon={CalendarDays}
          iconColor="text-slate-400"
        />
        <StatCard
          title="Present"
          value={presentCount}
          subtitle="Full day attendance"
          icon={CheckCircle}
          iconColor="text-emerald-400"
          badge={{ text: `${presentCount}d`, type: 'success' }}
        />
        <StatCard
          title="Half Day"
          value={halfDayCount}
          subtitle="< 4.5 hours shifts"
          icon={Clock}
          iconColor="text-amber-400"
          badge={{ text: `${halfDayCount}d`, type: 'warning' }}
        />
        <StatCard
          title="On Leave"
          value={leaveCount}
          subtitle="Approved time-off"
          icon={CalendarIcon}
          iconColor="text-indigo-400"
          badge={{ text: `${leaveCount}d`, type: 'neutral' }}
        />
        <StatCard
          title="Attendance Rate"
          value={`${attendanceRate}%`}
          subtitle="Compliance score"
          icon={Percent}
          iconColor="text-purple-400"
          badge={{ text: attendanceRate >= 90 ? 'Excellent' : 'Fair', type: 'purple' }}
        />
      </div>

      {/* Attendance Table */}
      <div className="bg-[#111726] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-[#0d1322] border-b border-slate-800 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">Daily Attendance Breakdown</span>
          <span className="text-[11px] text-slate-400 font-mono">{records.length} records in period</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] text-slate-400 uppercase bg-[#0a0f1c] border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Day</th>
                <th className="py-2.5 px-3">Check-In</th>
                <th className="py-2.5 px-3">Check-Out</th>
                <th className="py-2.5 px-3">Work Hours</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Remarks / Approvals</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Loading attendance records...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No attendance records for {selectedMonth}.
                  </td>
                </tr>
              ) : (
                records.map(rec => {
                  const dayName = new Date(rec.date).toLocaleDateString('en-US', { weekday: 'short' });
                  return (
                    <tr key={rec.id} className="hover:bg-slate-800/30 transition">
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-200">{rec.date}</td>
                      <td className="py-2.5 px-3 text-slate-400">{dayName}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">{rec.checkIn || '--:--'}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">{rec.checkOut || '--:--'}</td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-purple-300">
                        {rec.workHours ? `${rec.workHours} hrs` : '--'}
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusBadge status={rec.status} size="sm" />
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-400">
                        {rec.notes || rec.modifiedBy ? (
                          <span>
                            {rec.notes} {rec.modifiedBy ? `(by ${rec.modifiedBy})` : ''}
                          </span>
                        ) : (
                          <span className="text-slate-600">—</span>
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
  );
};
