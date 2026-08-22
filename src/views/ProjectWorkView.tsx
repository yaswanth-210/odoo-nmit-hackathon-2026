import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Plus,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Users,
  Search,
  Filter,
  Trash2,
  Edit2,
  ChevronLeft,
  ChevronRight,
  Send,
  X,
  Sparkles,
  TrendingUp,
  Layers,
  ArrowRight,
  UserCheck,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import { WorkAssignment, Employee, ProjectPriority, ProjectStatus } from '../types.ts';
import { StatCard } from '../components/StatCard.tsx';

const PRIORITY_COLORS: Record<ProjectPriority, { bg: string; text: string; border: string }> = {
  Critical: { bg: 'bg-rose-950/80', text: 'text-rose-300', border: 'border-rose-800' },
  High: { bg: 'bg-amber-950/80', text: 'text-amber-300', border: 'border-amber-800' },
  Medium: { bg: 'bg-blue-950/80', text: 'text-blue-300', border: 'border-blue-800' },
  Low: { bg: 'bg-slate-800', text: 'text-slate-300', border: 'border-slate-700' },
};

const STATUS_COLORS: Record<ProjectStatus, { bg: string; text: string; border: string }> = {
  'To Do': { bg: 'bg-slate-800', text: 'text-slate-300', border: 'border-slate-700' },
  'In Progress': { bg: 'bg-blue-950/80', text: 'text-blue-300', border: 'border-blue-800' },
  'Under Review': { bg: 'bg-purple-950/80', text: 'text-purple-300', border: 'border-purple-800' },
  'Completed': { bg: 'bg-emerald-950/80', text: 'text-emerald-300', border: 'border-emerald-800' },
};

const PROJECT_PALETTE = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];

export const ProjectWorkView: React.FC = () => {
  const { user } = useAuth();
  const isManagerOrAdmin = user?.role === 'MANAGER' || user?.role === 'HR' || user?.role === 'ADMIN';

  const [projects, setProjects] = useState<WorkAssignment[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'calendar' | 'board'>('calendar');

  // Filter state
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // New/Edit Project Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [empSearchQuery, setEmpSearchQuery] = useState('');

  // Form State
  const [projectName, setProjectName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedEmpIds, setSelectedEmpIds] = useState<string[]>([]);
  const [startDate, setStartDate] = useState(new Date().toISOString().substring(0, 10));
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().substring(0, 10);
  });
  const [priority, setPriority] = useState<ProjectPriority>('Medium');
  const [color, setColor] = useState('#8b5cf6');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Calendar Navigation State
  const [currentDate, setCurrentDate] = useState(() => new Date(2026, 7, 1));
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(() => new Date().toISOString().substring(0, 10));

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [projData, empData] = await Promise.all([
        isManagerOrAdmin ? api.getAllProjects() : api.getMyProjects(),
        api.getEmployees().catch(() => []),
      ]);
      setProjects(Array.isArray(projData) ? projData : []);
      setEmployees(Array.isArray(empData) ? empData : []);
    } catch (err) {
      console.error('Error loading projects:', err);
      setProjects([]);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, [isManagerOrAdmin]);

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim() || !title.trim() || selectedEmpIds.length === 0) {
      setStatusMessage({ text: 'Please provide Project Name, Title, and select at least one assigned employee.', type: 'error' });
      return;
    }

    if (new Date(startDate) > new Date(deadline)) {
      setStatusMessage({ text: 'Deadline must be on or after the Start Date.', type: 'error' });
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);

    const assignedTo = employees
      .filter(e => selectedEmpIds.includes(e.employeeId))
      .map(e => ({
        employeeId: e.employeeId,
        employeeName: e.personalDetails.fullName,
        department: e.jobDetails.department,
      }));

    try {
      if (editingProjectId) {
        await api.updateProject(editingProjectId, {
          projectName: projectName.trim(),
          title: title.trim(),
          description: description.trim(),
          assignedTo,
          startDate,
          deadline,
          priority,
          color,
        });
        setStatusMessage({ text: 'Project work assignment updated successfully!', type: 'success' });
      } else {
        await api.createProject({
          projectName: projectName.trim(),
          title: title.trim(),
          description: description.trim(),
          assignedTo,
          startDate,
          deadline,
          priority,
          color,
        });
        setStatusMessage({ text: 'Project work assigned! Employees have been notified and calendar timelines updated.', type: 'success' });
      }

      setIsModalOpen(false);
      resetForm();
      fetchInitialData();
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'Failed to save project assignment.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickProgressUpdate = async (project: WorkAssignment, newProgress: number) => {
    const newStatus: ProjectStatus = newProgress === 100 ? 'Completed' : newProgress > 0 ? 'In Progress' : 'To Do';
    try {
      await api.updateProject(project.id, { progress: newProgress, status: newStatus });
      setProjects(prev =>
        prev.map(p => (p.id === project.id ? { ...p, progress: newProgress, status: newStatus } : p))
      );
    } catch (err) {
      console.error('Error updating progress:', err);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project assignment?')) return;
    try {
      await api.deleteProject(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      setStatusMessage({ text: 'Project assignment deleted.', type: 'success' });
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'Failed to delete project.', type: 'error' });
    }
  };

  const resetForm = () => {
    setEditingProjectId(null);
    setProjectName('');
    setTitle('');
    setDescription('');
    setSelectedEmpIds([]);
    setEmpSearchQuery('');
    setStartDate(new Date().toISOString().substring(0, 10));
    const d = new Date();
    d.setDate(d.getDate() + 14);
    setDeadline(d.toISOString().substring(0, 10));
    setPriority('Medium');
    setColor('#8b5cf6');
  };

  const openCreateModal = async () => {
    resetForm();
    setStatusMessage(null);
    if (employees.length === 0) {
      try {
        const empData = await api.getEmployees();
        setEmployees(empData);
      } catch (err) {
        console.error('Error fetching employees for assignment:', err);
      }
    }
    setIsModalOpen(true);
  };

  const openEditModal = async (p: WorkAssignment) => {
    setEditingProjectId(p.id);
    setProjectName(p.projectName);
    setTitle(p.title);
    setDescription(p.description || '');
    setSelectedEmpIds(p.assignedTo.map(a => a.employeeId));
    setEmpSearchQuery('');
    setStartDate(p.startDate);
    setDeadline(p.deadline);
    setPriority(p.priority);
    setColor(p.color || '#8b5cf6');
    if (employees.length === 0) {
      try {
        const empData = await api.getEmployees();
        setEmployees(empData);
      } catch (err) {
        console.error('Error fetching employees for edit:', err);
      }
    }
    setIsModalOpen(true);
  };

  // Filtered Projects
  const filteredProjects = projects.filter(p => {
    const matchesSearch =
      p.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.assignedTo.some(a => a.employeeName.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Calendar Calculation
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  let startDayOfWeek = firstDayOfMonth.getDay() - 1;
  if (startDayOfWeek === -1) startDayOfWeek = 6;
  const totalDays = lastDayOfMonth.getDate();

  const calendarGrid = [];
  const prevMonthLastDay = new Date(year, month, 0).getDate();

  // Prev month padding
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const dNum = prevMonthLastDay - i;
    const dStr = `${year}-${String(month).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
    calendarGrid.push({ dateStr: dStr, dayNumber: dNum, isCurrentMonth: false });
  }

  // Current month days
  for (let i = 1; i <= totalDays; i++) {
    const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    calendarGrid.push({ dateStr: dStr, dayNumber: i, isCurrentMonth: true });
  }

  // Next month padding
  const remaining = (7 - (calendarGrid.length % 7)) % 7;
  for (let i = 1; i <= remaining; i++) {
    const dStr = `${year}-${String(month + 2).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    calendarGrid.push({ dateStr: dStr, dayNumber: i, isCurrentMonth: false });
  }

  // Active projects on selected calendar date
  const projectsOnSelectedDate = projects.filter(
    p => selectedCalendarDate >= p.startDate && selectedCalendarDate <= p.deadline
  );

  const completedCount = projects.filter(p => p.status === 'Completed').length;
  const inProgressCount = projects.filter(p => p.status === 'In Progress').length;
  const overdueCount = projects.filter(
    p => p.status !== 'Completed' && new Date(p.deadline) < new Date()
  ).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111726] border border-slate-800 rounded-xl p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-purple-400" />
            <h1 className="text-xl font-bold text-white tracking-tight">Project Work & Timeline Management</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {isManagerOrAdmin
              ? 'Assign projects, establish milestones, set strict deadlines, and oversee team workload on the calendar.'
              : 'View assigned project work, track milestones, monitor deadlines on your calendar, and update deliverables.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {isManagerOrAdmin && (
            <button
              onClick={openCreateModal}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-lg shadow-lg shadow-purple-900/20 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Assign New Project / Task
            </button>
          )}
        </div>
      </div>

      {/* Status Alerts */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-800 text-emerald-300'
              : 'bg-rose-950/70 border-rose-800 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-400" />}
            <span>{statusMessage.text}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-200">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Assigned Projects"
          value={projects.length.toString()}
          subtitle="Work packages active"
          icon={Briefcase}
        />
        <StatCard
          title="In Progress Work"
          value={inProgressCount.toString()}
          subtitle="Actively developing"
          icon={TrendingUp}
          trend={{ value: `${inProgressCount} active`, positive: true }}
        />
        <StatCard
          title="Completed Deliverables"
          value={completedCount.toString()}
          subtitle={`${Math.round((completedCount / (projects.length || 1)) * 100)}% overall completion`}
          icon={CheckCircle2}
        />
        <StatCard
          title="Overdue / Risk"
          value={overdueCount.toString()}
          subtitle="Passed target deadline"
          icon={Clock}
          trend={{ value: overdueCount > 0 ? 'Requires attention' : 'On track', positive: overdueCount === 0 }}
        />
      </div>

      {/* Controls / View Switcher */}
      <div className="bg-[#111726] border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by project name, task title, description, or assigned team member..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0a0f1c] border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-[#0a0f1c] border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-300">
            <Filter className="w-3.5 h-3.5 text-purple-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="All" className="bg-[#0f172a]">All Statuses</option>
              <option value="To Do" className="bg-[#0f172a]">To Do</option>
              <option value="In Progress" className="bg-[#0f172a]">In Progress</option>
              <option value="Under Review" className="bg-[#0f172a]">Under Review</option>
              <option value="Completed" className="bg-[#0f172a]">Completed</option>
            </select>
          </div>

          <div className="flex bg-[#0a0f1c] border border-slate-700/80 rounded-lg p-1">
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1 text-xs rounded transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'calendar' ? 'bg-purple-900/80 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Calendar Timeline
            </button>
            <button
              onClick={() => setViewMode('board')}
              className={`px-3 py-1 text-xs rounded transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'board' ? 'bg-purple-900/80 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Work Board
            </button>
          </div>
        </div>
      </div>

      {/* CALENDAR TIMELINE VIEW */}
      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar Grid (2 Cols) */}
          <div className="lg:col-span-2 bg-[#111726] border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-400" />
                <h2 className="text-sm font-bold text-slate-100">
                  {monthNames[month]} {year} &bull; Project Work Dates
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
                  className="p-1.5 rounded-lg bg-[#0a0f1c] border border-slate-800 text-slate-300 hover:bg-slate-800 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
                  className="p-1.5 rounded-lg bg-[#0a0f1c] border border-slate-800 text-slate-300 hover:bg-slate-800 transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Day of week headers */}
            <div className="grid grid-cols-7 gap-1 text-center font-mono text-[11px] text-slate-400 font-semibold border-b border-slate-800 pb-2">
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
              <span>Sun</span>
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-1.5">
              {calendarGrid.map((day, idx) => {
                const isSelected = day.dateStr === selectedCalendarDate;
                const activeProjects = projects.filter(
                  p => day.dateStr >= p.startDate && day.dateStr <= p.deadline
                );
                const hasDeadline = projects.some(p => p.deadline === day.dateStr);

                return (
                  <div
                    key={idx}
                    onClick={() => setSelectedCalendarDate(day.dateStr)}
                    className={`min-h-[72px] p-1.5 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-purple-950/60 border-purple-500 shadow-md ring-1 ring-purple-500'
                        : activeProjects.length > 0
                        ? 'bg-[#131b2e] border-slate-700 hover:border-purple-600/60'
                        : day.isCurrentMonth
                        ? 'bg-[#0a0f1c] border-slate-800/80 hover:bg-slate-800/40'
                        : 'bg-[#070b14] border-slate-900 opacity-40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-mono font-semibold ${
                          isSelected ? 'text-purple-300' : day.isCurrentMonth ? 'text-slate-200' : 'text-slate-500'
                        }`}
                      >
                        {day.dayNumber}
                      </span>
                      {hasDeadline && (
                        <span className="w-2 h-2 rounded-full bg-rose-500 ring-2 ring-rose-900 animate-ping" title="Project Deadline Today" />
                      )}
                    </div>

                    {/* Mini Project Chips */}
                    <div className="space-y-1 mt-1">
                      {activeProjects.slice(0, 2).map(p => (
                        <div
                          key={p.id}
                          style={{ borderColor: p.color || '#8b5cf6' }}
                          className="px-1 py-0.5 rounded text-[9px] font-medium bg-[#0f172a] text-purple-200 border-l-2 truncate leading-tight"
                          title={`${p.projectName}: ${p.title} (Deadline: ${p.deadline})`}
                        >
                          {p.projectName}
                        </div>
                      ))}
                      {activeProjects.length > 2 && (
                        <span className="text-[9px] text-slate-400 block font-mono pl-1">
                          +{activeProjects.length - 2} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Date Details Sidebar (1 Col) */}
          <div className="bg-[#111726] border border-slate-800 rounded-xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300">
                    Active Work on {selectedCalendarDate}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {projectsOnSelectedDate.length} project deliverable(s) active on this date.
                  </p>
                </div>
              </div>

              {projectsOnSelectedDate.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
                  <Calendar className="w-8 h-8 opacity-40" />
                  <p>No project timeline dates scheduled on {selectedCalendarDate}.</p>
                </div>
              ) : (
                <div className="space-y-3 mt-3 overflow-y-auto max-h-[460px] pr-1">
                  {projectsOnSelectedDate.map(p => {
                    const isDeadline = p.deadline === selectedCalendarDate;
                    return (
                      <div
                        key={p.id}
                        style={{ borderLeftColor: p.color || '#8b5cf6' }}
                        className="p-3 bg-[#0a0f1c] border border-slate-800 rounded-lg border-l-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300 font-mono">
                              {p.projectName}
                            </span>
                            <h4 className="text-xs font-bold text-white mt-0.5">{p.title}</h4>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                              STATUS_COLORS[p.status].bg
                            } ${STATUS_COLORS[p.status].text} ${STATUS_COLORS[p.status].border}`}
                          >
                            {p.status}
                          </span>
                        </div>

                        {p.description && (
                          <p className="text-[11px] text-slate-300 line-clamp-2">{p.description}</p>
                        )}

                        {/* Timeline duration info */}
                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800/80">
                          <span className="flex items-center gap-1 font-mono">
                            <Clock className="w-3 h-3 text-purple-400" />
                            {p.startDate} &rarr; {p.deadline}
                          </span>
                          {isDeadline && (
                            <span className="font-bold text-rose-400 bg-rose-950/80 px-1.5 py-0.5 rounded border border-rose-800 animate-pulse">
                              Deadline Day
                            </span>
                          )}
                        </div>

                        {/* Assigned Team Members */}
                        <div className="flex items-center justify-between text-[11px] text-slate-300">
                          <span className="text-[10px] text-slate-500">Assigned by:</span>
                          <span className="font-semibold text-purple-300">{p.assignedBy.name}</span>
                        </div>

                        {/* Progress slider / bar */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-slate-400">Completion</span>
                            <span className="font-mono text-purple-300 font-bold">{p.progress}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-purple-500 to-emerald-400 transition-all duration-300"
                              style={{ width: `${p.progress}%` }}
                            />
                          </div>
                        </div>

                        {/* Quick Progress Toggles */}
                        <div className="flex items-center gap-1.5 pt-1">
                          <button
                            onClick={() => handleQuickProgressUpdate(p, 25)}
                            className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] rounded"
                          >
                            25%
                          </button>
                          <button
                            onClick={() => handleQuickProgressUpdate(p, 50)}
                            className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] rounded"
                          >
                            50%
                          </button>
                          <button
                            onClick={() => handleQuickProgressUpdate(p, 100)}
                            className="px-1.5 py-0.5 bg-emerald-950 hover:bg-emerald-900 text-emerald-300 text-[10px] font-semibold rounded border border-emerald-800"
                          >
                            100% Done
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* WORK BOARD / CARDS VIEW */}
      {viewMode === 'board' && (
        <div className="bg-[#111726] border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-purple-400" />
              All Assigned Project Tasks ({filteredProjects.length})
            </h2>
            <span className="text-[11px] text-slate-400 font-mono">Real-time team deliverables</span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-3">
              <div className="w-7 h-7 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
              <span>Loading project work...</span>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
              <Briefcase className="w-8 h-8 opacity-40" />
              <p>No project assignments found.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {filteredProjects.map((p) => (
                <div
                  key={p.id}
                  className="p-5 hover:bg-[#131d33] transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        style={{ backgroundColor: `${p.color || '#8b5cf6'}20`, color: p.color || '#8b5cf6', borderColor: `${p.color || '#8b5cf6'}60` }}
                        className="px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase rounded border"
                      >
                        {p.projectName}
                      </span>
                      <h3 className="text-sm font-bold text-white">{p.title}</h3>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                          PRIORITY_COLORS[p.priority].bg
                        } ${PRIORITY_COLORS[p.priority].text} ${PRIORITY_COLORS[p.priority].border}`}
                      >
                        {p.priority} Priority
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                          STATUS_COLORS[p.status].bg
                        } ${STATUS_COLORS[p.status].text} ${STATUS_COLORS[p.status].border}`}
                      >
                        {p.status}
                      </span>
                    </div>

                    {p.description && (
                      <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                        {p.description}
                      </p>
                    )}

                    <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <Clock className="w-3.5 h-3.5 text-purple-400" />
                        <span>Timeline: <strong className="text-slate-200">{p.startDate}</strong> to <strong className="text-rose-300">{p.deadline}</strong></span>
                      </div>
                      <span>&bull;</span>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Team: <strong className="text-slate-200">{p.assignedTo.map(a => a.employeeName).join(', ')}</strong></span>
                      </div>
                      <span>&bull;</span>
                      <div>
                        <span>Assigned By: <strong className="text-purple-300">{p.assignedBy.name}</strong></span>
                      </div>
                    </div>

                    {/* Progress Bar with Interactive Slider */}
                    <div className="max-w-md pt-1 space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Progress</span>
                        <span className="font-mono text-purple-300 font-bold">{p.progress}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={p.progress}
                        onChange={(e) => handleQuickProgressUpdate(p, parseInt(e.target.value))}
                        className="w-full accent-purple-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Actions for Manager / Admin */}
                  <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
                    {isManagerOrAdmin && (
                      <>
                        <button
                          onClick={() => openEditModal(p)}
                          className="px-3 py-1.5 bg-[#0a0f1c] hover:bg-slate-800 text-slate-300 text-xs font-medium rounded border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-purple-400" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteProject(p.id)}
                          className="px-2.5 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 text-xs rounded border border-rose-800/60 transition cursor-pointer"
                          title="Delete Assignment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CREATE / EDIT PROJECT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-[#111726] border border-slate-800 rounded-xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#0d1322]">
              <div className="flex items-center gap-2.5">
                <Briefcase className="w-5 h-5 text-purple-400" />
                <h3 className="text-sm font-bold text-white">
                  {editingProjectId ? 'Edit Project Work Assignment' : 'Assign Project Work to Employees'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 transition p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Project & Task Title */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Project / Client Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Odoo ERP Integration / Mobile App v2"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Task / Deliverable Title <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Backend API Auth & Database Schema"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Assign to Employees (Multi-select) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-slate-300 font-medium text-xs">
                    Select Team Members / Employees <span className="text-rose-400">*</span>
                  </label>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-mono text-purple-300 font-semibold bg-purple-950/80 px-2 py-0.5 rounded border border-purple-800">
                      {selectedEmpIds.length} of {employees.length} selected
                    </span>
                    {employees.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setSelectedEmpIds(employees.map(e => e.employeeId))}
                          className="text-purple-400 hover:text-purple-300 hover:underline cursor-pointer"
                        >
                          Select All
                        </button>
                        <span className="text-slate-600">&bull;</span>
                        <button
                          type="button"
                          onClick={() => setSelectedEmpIds([])}
                          className="text-slate-400 hover:text-slate-300 hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Instant Search Bar */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={empSearchQuery}
                    onChange={(e) => setEmpSearchQuery(e.target.value)}
                    placeholder="Search employees by name, ID (e.g. EMP-1001), or department..."
                    className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  />
                  {empSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setEmpSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Employee Cards Grid */}
                <div className="max-h-44 overflow-y-auto p-2 bg-[#0a0f1c] border border-slate-700/80 rounded-lg grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {employees
                    .filter((emp) => {
                      if (!empSearchQuery.trim()) return true;
                      const q = empSearchQuery.toLowerCase();
                      return (
                        emp.personalDetails.fullName.toLowerCase().includes(q) ||
                        emp.employeeId.toLowerCase().includes(q) ||
                        emp.jobDetails.department.toLowerCase().includes(q) ||
                        (emp.jobDetails.designation && emp.jobDetails.designation.toLowerCase().includes(q))
                      );
                    })
                    .map((emp) => {
                      const isSelected = selectedEmpIds.includes(emp.employeeId);
                      return (
                        <div
                          key={emp.employeeId}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedEmpIds(prev => prev.filter(id => id !== emp.employeeId));
                            } else {
                              setSelectedEmpIds(prev => [...prev, emp.employeeId]);
                            }
                          }}
                          className={`p-2 rounded-lg border flex items-center justify-between cursor-pointer transition ${
                            isSelected
                              ? 'bg-purple-950/80 border-purple-500 text-purple-100 shadow-xs'
                              : 'bg-[#0d1424] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {emp.profilePicture ? (
                              <img
                                src={emp.profilePicture}
                                alt={emp.personalDetails.fullName}
                                className="w-7 h-7 rounded-full object-cover border border-purple-800/60 shrink-0"
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-purple-900/60 border border-purple-700 text-purple-300 font-bold text-[10px] flex items-center justify-center shrink-0">
                                {emp.personalDetails.fullName.charAt(0)}
                              </div>
                            )}
                            <div className="truncate">
                              <span className="font-semibold text-slate-200 block text-xs truncate">
                                {emp.personalDetails.fullName}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono block truncate">
                                {emp.employeeId} &bull; {emp.jobDetails.department}
                              </span>
                            </div>
                          </div>
                          <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ml-1.5 ${
                            isSelected
                              ? 'bg-purple-600 border-purple-400 text-white'
                              : 'border-slate-600 bg-slate-900'
                          }`}>
                            {isSelected && <Check className="w-3 h-3 text-white stroke-[3]" />}
                          </div>
                        </div>
                      );
                    })}

                  {employees.filter((emp) => {
                    if (!empSearchQuery.trim()) return true;
                    const q = empSearchQuery.toLowerCase();
                    return (
                      emp.personalDetails.fullName.toLowerCase().includes(q) ||
                      emp.employeeId.toLowerCase().includes(q) ||
                      emp.jobDetails.department.toLowerCase().includes(q)
                    );
                  }).length === 0 && (
                    <div className="col-span-full py-4 text-center text-slate-500 text-xs">
                      No employees match "{empSearchQuery}".
                    </div>
                  )}
                </div>
                <p className="text-[10px] text-slate-500">
                  Selected team members will see project dates marked on their Calendar and receive an automated task notification.
                </p>
              </div>

              {/* Timeline Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Start Date <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Project Deadline Date <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Priority & Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Priority Level <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as ProjectPriority)}
                    className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-purple-500 cursor-pointer"
                  >
                    <option value="Low">Low - Relaxed schedule</option>
                    <option value="Medium">Medium - Standard milestone</option>
                    <option value="High">High - Critical deliverable</option>
                    <option value="Critical">Critical - Urgent client blocker</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Calendar Timeline Color
                  </label>
                  <div className="flex items-center gap-2 pt-1">
                    {PROJECT_PALETTE.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setColor(hex)}
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 rounded-full transition cursor-pointer ${
                          color === hex ? 'ring-2 ring-white scale-110 shadow-md' : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Detailed Description */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Deliverable Instructions & Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Outline key technical specs, repo links, milestone targets, and deliverables..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#0a0f1c] border border-slate-700 rounded-lg p-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500 resize-none text-xs"
                />
              </div>

              {/* Modal footer */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold rounded-lg shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Saving...' : editingProjectId ? 'Update Project' : 'Assign & Notify Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
