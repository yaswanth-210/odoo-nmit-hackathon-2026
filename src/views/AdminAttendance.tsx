import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Search,
  Filter,
  Clock,
  Edit2,
  CheckCircle,
  XCircle,
  AlertCircle,
  Save,
  X,
  FileCheck2,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { AttendanceRecord, AttendanceStatus, Employee } from '../types.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { StatCard } from '../components/StatCard.tsx';

export const AdminAttendance: React.FC = () => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().substring(0, 10));
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [searchEmployee, setSearchEmployee] = useState('');

  // Edit Modal State
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [editCheckIn, setEditCheckIn] = useState('');
  const [editCheckOut, setEditCheckOut] = useState('');
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('Present');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const [attData, empData] = await Promise.all([
        api.getAllAttendance({ date: selectedDate || undefined }),
        api.getEmployees(),
      ]);
      setRecords(attData);
      setEmployees(empData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [selectedDate]);

  const openEditModal = (rec: AttendanceRecord) => {
    setEditingRecord(rec);
    setEditCheckIn(rec.checkIn || '09:00:00');
    setEditCheckOut(rec.checkOut || '18:00:00');
    setEditStatus(rec.status);
    setEditNotes(rec.notes || '');
  };

  const handleSaveCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    setSaving(true);
    try {
      await api.correctAttendance(editingRecord.id, {
        checkIn: editCheckIn,
        checkOut: editCheckOut,
        status: editStatus,
        notes: editNotes || 'Corrected by HR Administration',
      });
      setEditingRecord(null);
      setStatusMsg({ text: `Attendance log for ${editingRecord.employeeName} updated.`, type: 'success' });
      fetchAttendance();
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'Failed to update attendance', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // Filter logic
  const filteredRecords = records.filter(rec => {
    const matchesEmp =
      rec.employeeName.toLowerCase().includes(searchEmployee.toLowerCase()) ||
      rec.employeeId.toLowerCase().includes(searchEmployee.toLowerCase());
    const matchesDept = selectedDept === 'All' || rec.department === selectedDept;
    const matchesStatus = selectedStatus === 'All' || rec.status === selectedStatus;
    return matchesEmp && matchesDept && matchesStatus;
  });

  const presentCount = records.filter(r => r.status === 'Present').length;
  const halfDayCount = records.filter(r => r.status === 'Half Day').length;
  const leaveCount = records.filter(r => r.status === 'Leave').length;
  const absentCount = records.filter(r => r.status === 'Absent').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#111726] border border-divider rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-sm font-bold text-primary uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-purple-400" />
            Workforce Attendance & Timesheet Logs
          </h1>
          <p className="text-[11px] text-subtle mt-0.5">
            Monitor organizational check-in times, work hours compliance, and audit manual corrections.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            className="bg-surface border border-divider-strong rounded px-2.5 py-1 text-xs text-primary font-mono focus:outline-none focus:border-purple-500"
          />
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

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          title="Present On Date"
          value={presentCount}
          subtitle="Full day attendance"
          icon={CheckCircle}
          iconColor="text-emerald-400"
          badge={{ text: 'Present', type: 'success' }}
        />
        <StatCard
          title="Half Day Shifts"
          value={halfDayCount}
          subtitle="< 4.5 hours logged"
          icon={Clock}
          iconColor="text-amber-400"
          badge={{ text: 'Partial', type: 'warning' }}
        />
        <StatCard
          title="On Approved Leave"
          value={leaveCount}
          subtitle="Time off recorded"
          icon={FileCheck2}
          iconColor="text-purple-400"
          badge={{ text: 'Leave', type: 'purple' }}
        />
        <StatCard
          title="Absent / Unmarked"
          value={absentCount}
          subtitle="No check-in timestamp"
          icon={XCircle}
          iconColor="text-rose-400"
          badge={{ text: 'Absent', type: 'error' }}
        />
      </div>

      {/* Filters Toolbar */}
      <div className="p-3 bg-[#111726] border border-divider rounded-lg grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchEmployee}
            onChange={e => setSearchEmployee(e.target.value)}
            placeholder="Search employee name or ID..."
            className="w-full bg-surface border border-divider-strong/80 rounded px-2.5 py-1.5 pl-8 text-xs text-primary placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div>
          <select
            value={selectedDept}
            onChange={e => setSelectedDept(e.target.value)}
            className="w-full bg-surface border border-divider-strong/80 rounded px-2.5 py-1.5 text-xs text-primary focus:outline-none focus:border-purple-500"
          >
            <option value="All">All Departments</option>
            <option value="Engineering">Engineering</option>
            <option value="Product & Design">Product & Design</option>
            <option value="Human Resources">Human Resources</option>
            <option value="Marketing">Marketing</option>
            <option value="Finance">Finance</option>
          </select>
        </div>

        <div>
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="w-full bg-surface border border-divider-strong/80 rounded px-2.5 py-1.5 text-xs text-primary focus:outline-none focus:border-purple-500"
          >
            <option value="All">All Attendance Statuses</option>
            <option value="Present">Present</option>
            <option value="Half Day">Half Day</option>
            <option value="Leave">On Leave</option>
            <option value="Absent">Absent</option>
          </select>
        </div>
      </div>

      {/* Attendance Records Table */}
      <div className="bg-[#111726] border border-divider rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-[#0d1322] border-b border-divider flex items-center justify-between">
          <span className="text-xs font-bold text-secondary uppercase tracking-wider">
            Daily Records ({filteredRecords.length})
          </span>
          <span className="text-[11px] text-subtle font-mono">Date: {selectedDate}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] text-subtle uppercase bg-surface border-b border-divider">
              <tr>
                <th className="py-2.5 px-3">Employee</th>
                <th className="py-2.5 px-3">Employee ID</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Check-In</th>
                <th className="py-2.5 px-3">Check-Out</th>
                <th className="py-2.5 px-3">Work Hours</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Correction Audit / Notes</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    Loading attendance records...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No attendance records for selected criteria.
                  </td>
                </tr>
              ) : (
                filteredRecords.map(rec => (
                  <tr key={rec.id} className="hover:bg-surface-raised/30 transition">
                    <td className="py-2.5 px-3 font-semibold text-primary">{rec.employeeName}</td>
                    <td className="py-2.5 px-3 font-mono text-purple-300">{rec.employeeId}</td>
                    <td className="py-2.5 px-3 text-muted">{rec.department}</td>
                    <td className="py-2.5 px-3 font-mono text-muted">{rec.checkIn || '--:--'}</td>
                    <td className="py-2.5 px-3 font-mono text-muted">{rec.checkOut || '--:--'}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-purple-300">
                      {rec.workHours ? `${rec.workHours} hrs` : '--'}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={rec.status} size="sm" />
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-subtle">
                      {rec.notes ? (
                        <span>
                          {rec.notes} {rec.modifiedBy ? `(by ${rec.modifiedBy})` : ''}
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => openEditModal(rec)}
                        className="px-2.5 py-1 text-[11px] font-medium text-muted bg-surface-raised hover:bg-surface-elevated border border-divider-strong rounded inline-flex items-center gap-1 cursor-pointer transition"
                      >
                        <Edit2 className="w-3 h-3" />
                        Correct
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Correct Attendance Modal */}
      {editingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#0f172a] border border-divider-strong/80 rounded-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#141e33] border-b border-divider">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-secondary">
                  Correct Attendance ({editingRecord.employeeName})
                </h3>
              </div>
              <button onClick={() => setEditingRecord(null)} className="text-subtle hover:text-primary-strong p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCorrection} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted font-medium mb-1">Check-In Time</label>
                  <input
                    type="time"
                    step="1"
                    value={editCheckIn}
                    onChange={e => setEditCheckIn(e.target.value)}
                    className="w-full bg-[#111827] border border-divider-strong rounded px-2.5 py-1.5 text-primary font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-muted font-medium mb-1">Check-Out Time</label>
                  <input
                    type="time"
                    step="1"
                    value={editCheckOut}
                    onChange={e => setEditCheckOut(e.target.value)}
                    className="w-full bg-[#111827] border border-divider-strong rounded px-2.5 py-1.5 text-primary font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-muted font-medium mb-1">Attendance Status</label>
                <select
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value as AttendanceStatus)}
                  className="w-full bg-[#111827] border border-divider-strong rounded px-2.5 py-1.5 text-primary focus:outline-none focus:border-purple-500"
                >
                  <option value="Present">Present</option>
                  <option value="Half Day">Half Day</option>
                  <option value="Leave">On Leave</option>
                  <option value="Absent">Absent</option>
                </select>
              </div>

              <div>
                <label className="block text-muted font-medium mb-1">Reason for Correction (Audit Log)</label>
                <textarea
                  required
                  rows={3}
                  value={editNotes}
                  onChange={e => setEditNotes(e.target.value)}
                  placeholder="e.g. Employee forgot badge; verified with security logs..."
                  className="w-full bg-[#111827] border border-divider-strong rounded px-3 py-2 text-primary focus:outline-none focus:border-purple-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-divider">
                <button
                  type="button"
                  onClick={() => setEditingRecord(null)}
                  className="px-3 py-1.5 bg-surface-raised hover:bg-surface-elevated text-muted rounded border border-divider-strong cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-primary-strong font-semibold rounded border border-purple-500 flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Updating...' : 'Save Correction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
