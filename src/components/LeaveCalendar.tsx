import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Percent,
  IndianRupee,
  User,
  Info,
  CalendarDays,
  Sparkles,
  Briefcase,
} from 'lucide-react';
import { LeaveRequest, WorkAssignment } from '../types.ts';
import { StatusBadge } from './StatusBadge.tsx';
import { formatINR } from '../utils/formatters.ts';

interface LeaveCalendarProps {
  leaves: LeaveRequest[];
  projects?: WorkAssignment[];
  title?: string;
  subtitle?: string;
  showEmployeeName?: boolean;
  onSelectLeave?: (leave: LeaveRequest) => void;
  onRequestLeaveClick?: () => void;
}

export const LeaveCalendar: React.FC<LeaveCalendarProps> = ({
  leaves,
  projects = [],
  title = 'Leave Approval & Schedule Calendar',
  subtitle = 'Track full-day and half-day approved leaves, pending requests, and financial deductions.',
  showEmployeeName = true,
  onSelectLeave,
  onRequestLeaveClick,
}) => {
  // Current view month & year
  const [currentDate, setCurrentDate] = useState(() => new Date(2026, 7, 1)); // Default to August 2026 or current
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });

  const [statusFilter, setStatusFilter] = useState<'All' | 'Approved' | 'Pending' | 'Rejected'>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Paid Leave' | 'Sick Leave' | 'Unpaid Leave' | 'Half Day'>('All');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1));
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    setSelectedDateStr(`${y}-${m}-${d}`);
  };

  // Helper to check if date falls in leave range
  const isDateInLeave = (dateStr: string, leave: LeaveRequest) => {
    return dateStr >= leave.startDate && dateStr <= leave.endDate;
  };

  // Filter leaves
  const activeFilteredLeaves = useMemo(() => {
    return leaves.filter(l => {
      if (l.status === 'Cancelled') return false;
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      if (typeFilter === 'Half Day') {
        if (!l.isHalfDay && l.days !== 0.5) return false;
      } else if (typeFilter !== 'All' && l.leaveType !== typeFilter) {
        return false;
      }
      return true;
    });
  }, [leaves, statusFilter, typeFilter]);

  // Map of date string -> LeaveRequest[]
  const dateLeavesMap = useMemo(() => {
    const map = new Map<string, LeaveRequest[]>();
    for (const leave of activeFilteredLeaves) {
      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);

      // Iterate through each date in the leave
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const dStr = `${y}-${m}-${day}`;

        if (!map.has(dStr)) {
          map.set(dStr, []);
        }
        map.get(dStr)!.push(leave);
      }
    }
    return map;
  }, [activeFilteredLeaves]);

  // Calendar grid calculation (Sunday to Saturday or Monday to Sunday)
  // Let's use Monday as first day of week (standard business calendar)
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const totalDaysInMonth = lastDayOfMonth.getDate();
    // getDay(): 0 is Sunday, 1 is Monday... convert so Monday is 0, Sunday is 6
    let startDayOfWeek = firstDayOfMonth.getDay() - 1;
    if (startDayOfWeek === -1) startDayOfWeek = 6;

    const daysArray: Array<{
      dateStr: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isToday: boolean;
      leaves: LeaveRequest[];
      projects: WorkAssignment[];
    }> = [];

    const todayStr = new Date().toISOString().substring(0, 10);

    const getProjectsForDate = (dStr: string) =>
      projects.filter(p => dStr >= p.startDate && dStr <= p.deadline);

    // Previous month padding days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const pDay = prevMonthLastDay - i;
      const prevDate = new Date(year, month - 1, pDay);
      const y = prevDate.getFullYear();
      const m = String(prevDate.getMonth() + 1).padStart(2, '0');
      const d = String(pDay).padStart(2, '0');
      const dStr = `${y}-${m}-${d}`;
      daysArray.push({
        dateStr: dStr,
        dayNumber: pDay,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        leaves: dateLeavesMap.get(dStr) || [],
        projects: getProjectsForDate(dStr),
      });
    }

    // Current month days
    for (let d = 1; d <= totalDaysInMonth; d++) {
      const mStr = String(month + 1).padStart(2, '0');
      const dStr = `${year}-${mStr}-${String(d).padStart(2, '0')}`;
      daysArray.push({
        dateStr: dStr,
        dayNumber: d,
        isCurrentMonth: true,
        isToday: dStr === todayStr,
        leaves: dateLeavesMap.get(dStr) || [],
        projects: getProjectsForDate(dStr),
      });
    }

    // Next month padding days to complete 35 or 42 grid cells
    const remainingCells = (7 - (daysArray.length % 7)) % 7;
    for (let i = 1; i <= remainingCells; i++) {
      const nextDate = new Date(year, month + 1, i);
      const y = nextDate.getFullYear();
      const m = String(nextDate.getMonth() + 1).padStart(2, '0');
      const d = String(i).padStart(2, '0');
      const dStr = `${y}-${m}-${d}`;
      daysArray.push({
        dateStr: dStr,
        dayNumber: i,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        leaves: dateLeavesMap.get(dStr) || [],
        projects: getProjectsForDate(dStr),
      });
    }

    return daysArray;
  }, [year, month, dateLeavesMap, projects]);

  // Selected date leaves
  const selectedDateLeaves = useMemo(() => {
    return dateLeavesMap.get(selectedDateStr) || [];
  }, [dateLeavesMap, selectedDateStr]);

  // Format selected date nicely
  const selectedDateFormatted = useMemo(() => {
    if (!selectedDateStr) return '';
    const [y, m, d] = selectedDateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedDateStr]);

  // Helper for color coding
  const getLeaveColorStyle = (leave: LeaveRequest) => {
    if (leave.status === 'Rejected') {
      return {
        bg: 'bg-rose-950/70 border-rose-800 text-rose-300',
        dot: 'bg-rose-400',
        label: 'Rejected',
        icon: XCircle,
      };
    }
    if (leave.status === 'Pending') {
      return {
        bg: 'bg-amber-950/70 border-amber-800 text-amber-300',
        dot: 'bg-amber-400',
        label: 'Pending',
        icon: Clock,
      };
    }
    // Approved
    if (leave.isHalfDay || leave.days === 0.5) {
      return {
        bg: 'bg-sky-950/80 border-sky-800 text-sky-200',
        dot: 'bg-sky-400',
        label: `½ Day (${leave.leaveType})`,
        icon: CheckCircle2,
      };
    }
    if (leave.leaveType === 'Paid Leave') {
      return {
        bg: 'bg-emerald-950/80 border-emerald-800 text-emerald-300',
        dot: 'bg-emerald-400',
        label: 'Paid Approved',
        icon: CheckCircle2,
      };
    }
    if (leave.leaveType === 'Sick Leave') {
      return {
        bg: 'bg-blue-950/80 border-blue-800 text-blue-300',
        dot: 'bg-blue-400',
        label: 'Sick Approved',
        icon: CheckCircle2,
      };
    }
    return {
      bg: 'bg-orange-950/80 border-orange-800 text-orange-300',
      dot: 'bg-orange-400',
      label: 'Unpaid LOP',
      icon: CheckCircle2,
    };
  };

  return (
    <div className="bg-[#111726] border border-divider rounded-lg p-5 space-y-4">
      {/* Calendar Header & Toolbar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-divider">
        <div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-purple-400" />
            <h2 className="text-sm font-bold text-primary uppercase tracking-wider">{title}</h2>
          </div>
          <p className="text-[11px] text-subtle mt-0.5">{subtitle}</p>
        </div>

        {/* Month Navigation & Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-surface border border-divider-strong/80 rounded p-1">
            <button
              onClick={handlePrevMonth}
              title="Previous Month"
              className="p-1 text-subtle hover:text-primary-strong rounded hover:bg-surface-raised transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-bold text-secondary font-mono select-none min-w-[140px] text-center">
              {monthNames[month]} {year}
            </span>
            <button
              onClick={handleNextMonth}
              title="Next Month"
              className="p-1 text-subtle hover:text-primary-strong rounded hover:bg-surface-raised transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleToday}
            className="px-2.5 py-1 text-xs bg-surface-raised hover:bg-surface-elevated text-secondary rounded border border-divider-strong font-medium cursor-pointer transition"
          >
            Today
          </button>

          {onRequestLeaveClick && (
            <button
              onClick={onRequestLeaveClick}
              className="px-3 py-1 text-xs bg-purple-600 hover:bg-purple-500 text-primary-strong rounded border border-purple-500 font-semibold cursor-pointer transition flex items-center gap-1"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Apply Leave
            </button>
          )}
        </div>
      </div>

      {/* Filter Chips Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-subtle mr-1 font-medium">Status:</span>
          {(['All', 'Approved', 'Pending', 'Rejected'] as const).map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-0.5 rounded text-[11px] font-medium transition cursor-pointer border ${
                statusFilter === st
                  ? 'bg-purple-600 text-primary-strong border-purple-500 shadow-xs'
                  : 'bg-surface text-subtle border-divider hover:text-secondary hover:border-divider-strong'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-subtle mr-1 font-medium">Category:</span>
          {(['All', 'Paid Leave', 'Sick Leave', 'Unpaid Leave', 'Half Day'] as const).map(tp => (
            <button
              key={tp}
              onClick={() => setTypeFilter(tp)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer border ${
                typeFilter === tp
                  ? 'bg-purple-600 text-primary-strong border-purple-500'
                  : 'bg-surface text-subtle border-divider hover:text-secondary'
              }`}
            >
              {tp}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Color Legend */}
      <div className="p-2.5 bg-surface border border-slate-300/80 dark:border-divider/80 rounded-lg flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted">
        <div className="flex items-center gap-1.5 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block shadow-xs shadow-emerald-500/50"></span>
          <span>Paid Leave (Approved)</span>
        </div>
        <div className="flex items-center gap-1.5 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block"></span>
          <span>Half Day (0.5d)</span>
        </div>
        <div className="flex items-center gap-1.5 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-400 inline-block"></span>
          <span>Sick Leave</span>
        </div>
        <div className="flex items-center gap-1.5 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-400 inline-block"></span>
          <span>Unpaid Leave / LOP</span>
        </div>
        <div className="flex items-center gap-1.5 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
          <span>Pending Review</span>
        </div>
        <div className="flex items-center gap-1.5 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block"></span>
          <span>Rejected</span>
        </div>
      </div>

      {/* Main Calendar Grid */}
      <div className="border border-divider rounded-lg overflow-hidden bg-[#090d18]">
        {/* Days of Week Header */}
        <div className="grid grid-cols-7 bg-[#0d1322] border-b border-divider text-center text-[11px] font-semibold text-subtle uppercase py-2">
          <div>Mon</div>
          <div>Tue</div>
          <div>Wed</div>
          <div>Thu</div>
          <div>Fri</div>
          <div className="text-purple-400/80">Sat</div>
          <div className="text-rose-400/80">Sun</div>
        </div>

        {/* Days Grid Cells */}
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-800/60 font-sans">
          {calendarDays.map((cell, idx) => {
            const isSelected = cell.dateStr === selectedDateStr;
            const hasLeaves = cell.leaves.length > 0;

            return (
              <div
                key={idx}
                onClick={() => setSelectedDateStr(cell.dateStr)}
                className={`min-h-[92px] p-1.5 flex flex-col justify-between transition cursor-pointer relative ${
                  !cell.isCurrentMonth
                    ? 'bg-[#070a12]/70 text-slate-600'
                    : 'bg-[#0d1322]/40 hover:bg-surface-raised/40 text-secondary'
                } ${isSelected ? 'ring-2 ring-purple-500 bg-purple-950/20 z-10' : ''}`}
              >
                {/* Day Number Header */}
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-mono font-medium px-1.5 py-0.5 rounded ${
                      cell.isToday
                        ? 'bg-purple-600 text-primary-strong font-bold'
                        : isSelected
                        ? 'text-purple-300 font-bold'
                        : cell.isCurrentMonth
                        ? 'text-muted'
                        : 'text-slate-600'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {hasLeaves && (
                    <span className="text-[9px] font-mono font-bold px-1 py-0.2 rounded bg-purple-950/80 border border-purple-800 text-purple-300">
                      {cell.leaves.length} {cell.leaves.length === 1 ? 'req' : 'reqs'}
                    </span>
                  )}
                </div>

                {/* Leaves Chips on this day */}
                <div className="space-y-1 my-1 overflow-hidden">
                  {cell.leaves.slice(0, 2).map((l, lIdx) => {
                    const style = getLeaveColorStyle(l);
                    const isHalf = l.isHalfDay || l.days === 0.5;

                    return (
                      <div
                        key={lIdx}
                        onClick={e => {
                          e.stopPropagation();
                          setSelectedDateStr(cell.dateStr);
                          if (onSelectLeave) onSelectLeave(l);
                        }}
                        className={`px-1.5 py-0.5 rounded text-[9.5px] border truncate flex items-center gap-1 font-medium transition ${style.bg}`}
                        title={`${showEmployeeName ? l.employeeName + ' - ' : ''}${l.leaveType} (${l.days}d) - ${l.status}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`}></span>
                        <span className="truncate">
                          {isHalf && <strong className="text-sky-300 font-mono">½ </strong>}
                          {showEmployeeName ? `${l.employeeName.split(' ')[0]}: ` : ''}
                          {l.leaveType.replace(' Leave', '')}
                        </span>
                      </div>
                    );
                  })}

                  {cell.leaves.length > 2 && (
                    <div className="text-[9px] text-purple-400 font-mono font-medium px-1">
                      +{cell.leaves.length - 2} more...
                    </div>
                  )}

                  {/* Project Work Indicators on this date */}
                  {cell.projects && cell.projects.slice(0, 1).map((p) => (
                    <div
                      key={p.id}
                      style={{ borderColor: p.color || '#8b5cf6' }}
                      className="px-1 py-0.5 rounded text-[9px] font-medium bg-[#1e1b4b]/80 text-purple-200 border-l-2 truncate flex items-center gap-1 leading-tight"
                      title={`Project: ${p.projectName} - ${p.title} (Deadline: ${p.deadline})`}
                    >
                      <Briefcase className="w-2.5 h-2.5 text-purple-400 shrink-0" />
                      <span className="truncate">{p.projectName}</span>
                    </div>
                  ))}
                </div>

                {/* Bottom indicators */}
                <div className="text-[9px] text-slate-500 font-mono flex justify-between items-center">
                  {cell.isToday && <span className="text-[9px] text-purple-400 font-bold">TODAY</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Date Details Panel / Drawer */}
      <div className="p-4 bg-surface border border-divider rounded-lg space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-2.5 border-b border-divider gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-purple-400" />
            <h3 className="text-xs font-bold text-secondary">
              Scheduled Leaves on <span className="text-purple-300 font-mono">{selectedDateFormatted}</span>
            </h3>
          </div>
          <span className="text-[11px] text-subtle font-mono">
            {selectedDateLeaves.length} {selectedDateLeaves.length === 1 ? 'leave recorded' : 'leaves recorded'}
          </span>
        </div>

        {selectedDateLeaves.length === 0 ? (
          <div className="py-6 text-center text-slate-500 text-xs">
            <p>No leaves or time-off scheduled for {selectedDateFormatted}.</p>
            {onRequestLeaveClick && (
              <button
                onClick={onRequestLeaveClick}
                className="mt-2 text-xs text-purple-400 hover:text-purple-300 underline font-medium cursor-pointer"
              >
                Apply for leave on this date &rarr;
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {selectedDateLeaves.map(leave => {
              const style = getLeaveColorStyle(leave);
              const isHalf = leave.isHalfDay || leave.days === 0.5;

              return (
                <div
                  key={leave.id}
                  className={`p-3 rounded-lg border flex flex-col justify-between gap-2.5 bg-[#111726] border-divider hover:border-divider-strong transition`}
                >
                  {/* Top: Employee & Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-primary">{leave.employeeName}</span>
                        <span className="text-[10px] font-mono text-purple-300 bg-purple-950/80 px-1.5 py-0.2 rounded border border-purple-800">
                          {leave.employeeId}
                        </span>
                        <span className="text-[10px] text-subtle">({leave.department})</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[11px]">
                        <span className={`px-2 py-0.5 rounded font-semibold border ${style.bg}`}>
                          {leave.leaveType}
                        </span>
                        <span className="font-mono text-muted font-bold">
                          {isHalf ? `0.5 Day (Half Day)` : `${leave.days} Day(s)`}
                        </span>
                        {leave.halfDaySession && (
                          <span className="text-[10px] text-sky-300 bg-sky-950/60 px-1.5 py-0.5 rounded border border-sky-800">
                            {leave.halfDaySession}
                          </span>
                        )}
                      </div>
                    </div>

                    <StatusBadge status={leave.status} size="sm" />
                  </div>

                  {/* Date range & reason */}
                  <div className="text-[11px] text-muted bg-surface p-2 rounded border border-slate-300/80 dark:border-divider/80">
                    <div className="flex items-center justify-between text-subtle mb-1">
                      <span>Period: <strong className="text-secondary font-mono">{leave.startDate}</strong> to <strong className="text-secondary font-mono">{leave.endDate}</strong></span>
                    </div>
                    <p className="italic text-muted line-clamp-2">"{leave.reason}"</p>
                  </div>

                  {/* Financial & Salary Deduction Metrics */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-300/80 dark:border-divider/80 text-[11px]">
                    <div className="p-2 bg-[#090d18] rounded border border-divider">
                      <span className="text-[10px] text-subtle flex items-center gap-1">
                        <Percent className="w-3 h-3 text-purple-400" />
                        Salary Cut %
                      </span>
                      <span className="text-xs font-mono font-bold text-rose-400 block mt-0.5">
                        {leave.salaryCutPercentage ? `${leave.salaryCutPercentage}%` : `${((leave.days / 30) * 100).toFixed(2)}%`}
                      </span>
                    </div>

                    <div className="p-2 bg-[#090d18] rounded border border-divider">
                      <span className="text-[10px] text-subtle flex items-center gap-1">
                        <IndianRupee className="w-3 h-3 text-emerald-400" />
                        Deduction Amount
                      </span>
                      <span className="text-xs font-mono font-bold text-amber-300 block mt-0.5">
                        {leave.salaryCutAmount
                          ? formatINR(leave.salaryCutAmount)
                          : formatINR(Math.round(leave.days * (leave.dailyRate || 2500)))}
                      </span>
                    </div>
                  </div>

                  {/* Approver comments */}
                  {leave.adminComment && (
                    <div className="text-[10px] text-subtle flex items-center gap-1.5">
                      <Info className="w-3 h-3 text-purple-400 shrink-0" />
                      <span>Note: {leave.adminComment} {leave.approvedBy ? `(by ${leave.approvedBy})` : ''}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Active Project Work deliverables on this date */}
        {projects.filter(p => selectedDateStr >= p.startDate && selectedDateStr <= p.deadline).length > 0 && (
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="flex items-center gap-2">
              <Briefcase className="w-3.5 h-3.5 text-purple-400" />
              <h4 className="text-xs font-bold text-purple-200">
                Assigned Project Work on this Date
              </h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {projects
                .filter(p => selectedDateStr >= p.startDate && selectedDateStr <= p.deadline)
                .map(p => (
                  <div
                    key={p.id}
                    style={{ borderLeftColor: p.color || '#8b5cf6' }}
                    className="p-2.5 bg-[#111726] border border-slate-800 border-l-4 rounded-lg text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white truncate">{p.projectName}: {p.title}</span>
                      <span className="text-[10px] font-mono text-purple-300 font-semibold">{p.progress}%</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>Timeline: {p.startDate} &rarr; {p.deadline}</span>
                      <span>By: {p.assignedBy.name}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
