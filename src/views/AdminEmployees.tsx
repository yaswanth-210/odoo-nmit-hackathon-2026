import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Filter,
  UserCheck,
  UserX,
  Edit,
  Trash2,
  X,
  Save,
  CheckCircle2,
  Eye,
  FileText,
  Calendar,
  IndianRupee,
  Briefcase,
  User,
  ArrowLeft,
  Upload,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { Employee, AttendanceRecord, LeaveRequest, PayrollRecord, UserRole } from '../types.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { StatCard } from '../components/StatCard.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { directSaveEmployeeToFirestore } from '../services/firebase.ts';

interface AdminEmployeesProps {
  selectedEmpId?: string;
  onClearSelected?: () => void;
}

export const AdminEmployees: React.FC<AdminEmployeesProps> = ({ selectedEmpId, onClearSelected }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [activeEmployee, setActiveEmployee] = useState<Employee | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'personal' | 'job' | 'attendance' | 'leave' | 'payroll' | 'documents'>('overview');

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'id' | 'department'>('id');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // New Form State
  const [newEmpId, setNewEmpId] = useState(`EMP-${Math.floor(1000 + Math.random() * 9000)}`);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('+91 98765 00000');
  const [newAddress, setNewAddress] = useState('Bengaluru HQ Campus, India');
  const [newDob, setNewDob] = useState('1995-05-15');
  const [newDept, setNewDept] = useState(isAdmin ? 'Human Resources' : 'Engineering');
  const [newDesig, setNewDesig] = useState(isAdmin ? 'HR Talent Specialist' : 'Software Engineer');
  const [newBasicSal, setNewBasicSal] = useState(isAdmin ? 840000 : 720000);
  const [isEmailCustom, setIsEmailCustom] = useState(false);

  // Reset form when opening modal based on role
  const handleOpenAddModal = () => {
    const freshEmpId = `EMP-${Math.floor(1000 + Math.random() * 9000)}`;
    setNewEmpId(freshEmpId);
    setNewName('');
    setNewEmail('');
    setIsEmailCustom(false);
    setNewPhone('+91 98765 ' + Math.floor(10000 + Math.random() * 90000));
    setNewAddress('Bengaluru HQ Campus, India');
    setNewDob('1995-05-15');
    setNewDept(isAdmin ? 'Human Resources' : 'Engineering');
    setNewDesig(isAdmin ? 'HR Talent & Operations Specialist' : 'Software Specialist');
    setNewBasicSal(isAdmin ? 840000 : 720000);
    setIsAddModalOpen(true);
  };

  // Auto-generate company email as name is typed
  const handleNameChange = (nameVal: string) => {
    setNewName(nameVal);
    if (!isEmailCustom) {
      const parts = nameVal.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim().split(/\s+/).filter(Boolean);
      if (parts.length > 1) {
        setNewEmail(`${parts[0]}.${parts[parts.length - 1]}@dayflow.com`);
      } else if (parts.length === 1) {
        setNewEmail(`${parts[0]}@dayflow.com`);
      } else {
        setNewEmail('');
      }
    }
  };

  // Employee Detail Tab data states
  const [empAttendance, setEmpAttendance] = useState<AttendanceRecord[]>([]);
  const [empLeaves, setEmpLeaves] = useState<LeaveRequest[]>([]);
  const [empPayroll, setEmpPayroll] = useState<PayrollRecord[]>([]);

  // Editing state for active employee
  const [editPersonal, setEditPersonal] = useState<any>({});
  const [editJob, setEditJob] = useState<any>({});
  const [editSalary, setEditSalary] = useState<any>({});

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const data = await api.getEmployees();
      setEmployees(data);
      if (selectedEmpId) {
        const found = data.find(e => e.employeeId === selectedEmpId || e.id === selectedEmpId);
        if (found) {
          selectEmployee(found);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [selectedEmpId]);

  const selectEmployee = async (emp: Employee) => {
    setActiveEmployee(emp);
    setEditPersonal(emp.personalDetails);
    setEditJob(emp.jobDetails);
    setEditSalary(emp.salaryDetails);

    // Fetch related records
    try {
      const [attData, leaveData, payData] = await Promise.all([
        api.getAllAttendance({ employeeId: emp.employeeId }),
        api.getAllLeaves({ employeeId: emp.employeeId }),
        api.getAllPayroll({ employeeId: emp.employeeId }),
      ]);
      setEmpAttendance(attData);
      setEmpLeaves(leaveData);
      setEmpPayroll(payData.records);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newEmail || !newEmpId) return;

    try {
      const targetRole: UserRole = isAdmin ? 'HR' : 'EMPLOYEE';
      const hra = Math.round(newBasicSal * 0.4);
      const allowances = Math.round(newBasicSal * 0.2);
      const deductions = Math.round(newBasicSal * 0.12);

      const created = await api.createEmployee({
        employeeId: newEmpId,
        role: targetRole,
        personalDetails: {
          fullName: newName,
          email: newEmail,
          phone: newPhone,
          address: newAddress,
          dateOfBirth: newDob,
        },
        jobDetails: {
          department: newDept,
          designation: newDesig,
          joiningDate: new Date().toISOString().substring(0, 10),
          employmentType: 'Full-time',
          reportingManager: isAdmin ? 'Sarah Jenkins (Admin)' : 'Michael Chang (HR)',
          workLocation: 'Bengaluru HQ Campus',
        },
        salaryDetails: {
          basicSalary: newBasicSal,
          hra,
          allowances,
          deductions,
          grossSalary: newBasicSal + hra + allowances,
          netSalary: newBasicSal + hra + allowances - deductions,
          currency: 'INR',
        },
      });

      // Directly sync to live Firestore collections (employees & user_credentials)
      await directSaveEmployeeToFirestore(created, targetRole);

      setIsAddModalOpen(false);
      setStatusMsg({
        text: `${targetRole === 'HR' ? 'HR Staff Member' : 'Employee'} ${newName} (${newEmpId}) registered and updated in Firestore. Auto-assigned email: ${newEmail}`,
        type: 'success',
      });
      fetchEmployees();
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'Failed to create record', type: 'error' });
    }
  };

  const handleSaveActiveEmployee = async () => {
    if (!activeEmployee) return;
    try {
      const updated = await api.updateEmployee(activeEmployee.employeeId, {
        personalDetails: editPersonal,
        jobDetails: editJob,
        salaryDetails: editSalary,
      });

      // Directly update in live Firestore
      await directSaveEmployeeToFirestore(updated, activeEmployee.jobDetails?.role);

      setActiveEmployee(updated);
      setStatusMsg({ text: 'Record updated successfully in Firestore.', type: 'success' });
      fetchEmployees();
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'Failed to update record', type: 'error' });
    }
  };

  const handleDeactivate = async (empId: string) => {
    if (!confirm(`Are you sure you want to deactivate ${empId}?`)) return;
    try {
      await api.deactivateEmployee(empId);
      setStatusMsg({ text: `Account ${empId} deactivated.`, type: 'success' });
      fetchEmployees();
      if (activeEmployee?.employeeId === empId) {
        setActiveEmployee(null);
      }
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'Failed to deactivate', type: 'error' });
    }
  };

  // Role-based directory filtering
  const visibleEmployees = employees.filter(emp => {
    if (isAdmin) {
      // Admin only sees and manages HR staff
      return emp.jobDetails.department === 'Human Resources' || emp.employeeId === 'EMP-1002' || emp.employeeId === 'EMP-1004';
    } else {
      // HR sees regular workforce (non-Admin staff)
      return emp.jobDetails.department !== 'Executive Leadership' && emp.employeeId !== 'EMP-1001';
    }
  });

  const departments = ['All', ...Array.from(new Set(visibleEmployees.map(e => e.jobDetails.department)))];

  const filtered = visibleEmployees.filter(emp => {
    const matchesSearch =
      emp.personalDetails.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.jobDetails.designation.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDept = departmentFilter === 'All' || emp.jobDetails.department === departmentFilter;
    const matchesStatus =
      statusFilter === 'All' || (statusFilter === 'Active' ? emp.active : !emp.active);

    return matchesSearch && matchesDept && matchesStatus;
  });

  return (
    <div className="space-y-5">
      {/* If Employee is Selected -> Show Detail View with 7 tabs */}
      {activeEmployee ? (
        <div className="space-y-4">
          {/* Top Bar with Back Button */}
          <div className="bg-[#111726] border border-slate-800 rounded-lg p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                id="btn-back-to-employees"
                onClick={() => {
                  setActiveEmployee(null);
                  if (onClearSelected) onClearSelected();
                }}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-100">{activeEmployee.personalDetails.fullName}</h2>
                  <span className="px-2 py-0.5 text-xs font-mono font-medium bg-purple-950/80 border border-purple-800 text-purple-300 rounded">
                    {activeEmployee.employeeId}
                  </span>
                  <StatusBadge status={activeEmployee.active ? 'Active' : 'Inactive'} size="sm" />
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {activeEmployee.jobDetails.designation} &bull; {activeEmployee.jobDetails.department}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="btn-save-admin-emp"
                onClick={handleSaveActiveEmployee}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded border border-purple-500 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                Save Changes
              </button>
              <button
                onClick={() => handleDeactivate(activeEmployee.employeeId)}
                className="px-3 py-1.5 bg-rose-950/60 hover:bg-rose-900/80 text-rose-400 text-xs font-semibold rounded border border-rose-800/80 transition flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Deactivate
              </button>
            </div>
          </div>

          {/* 7 Tabs Bar */}
          <div className="border-b border-slate-800 flex items-center gap-1.5 bg-[#0c1220] p-1.5 rounded-t-lg overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview', icon: Eye },
              { id: 'personal', label: 'Personal', icon: User },
              { id: 'job', label: 'Job Profile', icon: Briefcase },
              { id: 'attendance', label: `Attendance (${empAttendance.length})`, icon: Calendar },
              { id: 'leave', label: `Leaves (${empLeaves.length})`, icon: FileText },
              { id: 'payroll', label: 'Payroll & Salary (₹)', icon: IndianRupee },
              { id: 'documents', label: `Documents (${activeEmployee.documents?.length || 0})`, icon: FileText },
            ].map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-purple-950/80 text-purple-300 border border-purple-800'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab Panes */}
          <div className="bg-[#111726] border border-slate-800 rounded-b-lg p-5">
            {/* 1. OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-[#0a0f1c] border border-slate-800 rounded">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Compensation</span>
                    <span className="text-xl font-bold font-mono text-emerald-400 mt-1 block">
                      ${activeEmployee.salaryDetails?.netSalary?.toLocaleString()} USD
                    </span>
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      Gross: ${activeEmployee.salaryDetails?.grossSalary?.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-4 bg-[#0a0f1c] border border-slate-800 rounded">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Leave Balance</span>
                    <span className="text-xl font-bold font-mono text-purple-300 mt-1 block">
                      {activeEmployee.leaveBalance?.paid ?? 20} Paid / {activeEmployee.leaveBalance?.sick ?? 10} Sick
                    </span>
                    <span className="text-[11px] text-slate-400 mt-1 block">Annual allocation FY26</span>
                  </div>

                  <div className="p-4 bg-[#0a0f1c] border border-slate-800 rounded">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Organization</span>
                    <span className="text-sm font-semibold text-slate-200 mt-1 block">
                      {activeEmployee.jobDetails.department}
                    </span>
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      Manager: {activeEmployee.jobDetails.reportingManager}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-[#0a0f1c] border border-slate-800 rounded space-y-2">
                    <h4 className="font-semibold text-purple-300 border-b border-slate-800 pb-1">Contact Summary</h4>
                    <p className="text-slate-300">Email: {activeEmployee.personalDetails.email}</p>
                    <p className="text-slate-300">Phone: {activeEmployee.personalDetails.phone}</p>
                    <p className="text-slate-300">Address: {activeEmployee.personalDetails.address}</p>
                    <p className="text-slate-300">Emergency: {activeEmployee.personalDetails.emergencyContact || 'None'}</p>
                  </div>

                  <div className="p-4 bg-[#0a0f1c] border border-slate-800 rounded space-y-2">
                    <h4 className="font-semibold text-purple-300 border-b border-slate-800 pb-1">Work Policy</h4>
                    <p className="text-slate-300">Joining Date: {activeEmployee.jobDetails.joiningDate}</p>
                    <p className="text-slate-300">Employment Type: {activeEmployee.jobDetails.employmentType}</p>
                    <p className="text-slate-300">Shift: {activeEmployee.jobDetails.shift || 'General Shift'}</p>
                    <p className="text-slate-300">Location: {activeEmployee.jobDetails.workLocation || 'Bengaluru HQ'}</p>
                  </div>
                </div>

                {/* Management Oversight & Provisioning Hierarchy */}
                <div className="p-4 bg-[#0a0f1c] border border-purple-900/40 rounded-lg space-y-2">
                  <h4 className="font-semibold text-purple-300 border-b border-slate-800 pb-1 flex items-center gap-1.5 text-xs">
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                    Management & Onboarding Authority
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block font-semibold">Managing HR Oversight</span>
                      <span className="font-bold text-slate-200 block text-xs mt-0.5">
                        {activeEmployee.managedBy?.name || 'Assigned HR Team (Sneha Patel)'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {activeEmployee.managedBy?.email || 'hr@company.com'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block font-semibold">Onboarded / Created By</span>
                      <span className="font-bold text-slate-200 block text-xs mt-0.5">
                        {activeEmployee.createdBy?.name || 'System Executive Administrator'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {activeEmployee.createdBy?.email || 'admin@dayflow.internal'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. PERSONAL TAB (EDITABLE BY ADMIN) */}
            {activeTab === 'personal' && (
              <div className="space-y-4 text-xs">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider pb-2 border-b border-slate-800">
                  Personal Particulars (Admin Edit Mode)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-400 mb-1">Full Legal Name</label>
                    <input
                      type="text"
                      value={editPersonal.fullName || ''}
                      onChange={e => setEditPersonal({ ...editPersonal, fullName: e.target.value })}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Corporate Email</label>
                    <input
                      type="email"
                      value={editPersonal.email || ''}
                      onChange={e => setEditPersonal({ ...editPersonal, email: e.target.value })}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Contact Phone</label>
                    <input
                      type="text"
                      value={editPersonal.phone || ''}
                      onChange={e => setEditPersonal({ ...editPersonal, phone: e.target.value })}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Emergency Contact</label>
                    <input
                      type="text"
                      value={editPersonal.emergencyContact || ''}
                      onChange={e => setEditPersonal({ ...editPersonal, emergencyContact: e.target.value })}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-slate-400 mb-1">Residential Address</label>
                    <input
                      type="text"
                      value={editPersonal.address || ''}
                      onChange={e => setEditPersonal({ ...editPersonal, address: e.target.value })}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={editPersonal.dateOfBirth || ''}
                      onChange={e => setEditPersonal({ ...editPersonal, dateOfBirth: e.target.value })}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500 font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3. JOB PROFILE TAB (EDITABLE BY ADMIN) */}
            {activeTab === 'job' && (
              <div className="space-y-4 text-xs">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider pb-2 border-b border-slate-800">
                  Job Designation & Hierarchy
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-400 mb-1">Department</label>
                    <input
                      type="text"
                      value={editJob.department || ''}
                      onChange={e => setEditJob({ ...editJob, department: e.target.value })}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Designation / Title</label>
                    <input
                      type="text"
                      value={editJob.designation || ''}
                      onChange={e => setEditJob({ ...editJob, designation: e.target.value })}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Reporting Manager</label>
                    <input
                      type="text"
                      value={editJob.reportingManager || ''}
                      onChange={e => setEditJob({ ...editJob, reportingManager: e.target.value })}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Work Location</label>
                    <input
                      type="text"
                      value={editJob.workLocation || ''}
                      onChange={e => setEditJob({ ...editJob, workLocation: e.target.value })}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 4. ATTENDANCE FOR THIS EMPLOYEE */}
            {activeTab === 'attendance' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Attendance Records</h3>
                  <span className="text-xs font-mono text-purple-300">{empAttendance.length} logs</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[10px] text-slate-400 uppercase bg-[#0a0f1c] border-b border-slate-800">
                      <tr>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">In</th>
                        <th className="py-2 px-3">Out</th>
                        <th className="py-2 px-3">Hours</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 px-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {empAttendance.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-4 text-center text-slate-500">No attendance logs.</td>
                        </tr>
                      ) : (
                        empAttendance.map(a => (
                          <tr key={a.id} className="hover:bg-slate-800/30">
                            <td className="py-2 px-3 text-slate-200">{a.date}</td>
                            <td className="py-2 px-3 text-slate-300">{a.checkIn || '--:--'}</td>
                            <td className="py-2 px-3 text-slate-300">{a.checkOut || '--:--'}</td>
                            <td className="py-2 px-3 font-semibold text-purple-300">{a.workHours}h</td>
                            <td className="py-2 px-3 font-sans"><StatusBadge status={a.status} size="sm" /></td>
                            <td className="py-2 px-3 text-[11px] font-sans text-slate-400">{a.notes || '—'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 5. LEAVE HISTORY FOR THIS EMPLOYEE */}
            {activeTab === 'leave' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Leave Applications</h3>
                  <span className="text-xs font-mono text-purple-300">{empLeaves.length} requests</span>
                </div>
                <div className="divide-y divide-slate-800/60">
                  {empLeaves.length === 0 ? (
                    <p className="py-4 text-center text-slate-500 text-xs">No leave requests.</p>
                  ) : (
                    empLeaves.map(l => (
                      <div key={l.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-200">{l.leaveType}</span>
                            <span className="font-mono text-slate-400">({l.days} days)</span>
                            <StatusBadge status={l.status} size="sm" />
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {l.startDate} to {l.endDate} &bull; Reason: {l.reason}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 6. PAYROLL FOR THIS EMPLOYEE (EDITABLE BY ADMIN) */}
            {activeTab === 'payroll' && (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div>
                    <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Salary & CTC Setup</h3>
                    <p className="text-[11px] text-slate-400">Authorized Admin and HR can adjust salary parameters.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-400 mb-1">Basic Salary (₹ Annual)</label>
                    <input
                      type="number"
                      value={editSalary.basicSalary || 0}
                      onChange={e => {
                        const basic = Number(e.target.value);
                        const hra = editSalary.hra || 0;
                        const allowances = editSalary.allowances || 0;
                        const deductions = editSalary.deductions || 0;
                        const gross = basic + hra + allowances;
                        setEditSalary({
                          ...editSalary,
                          basicSalary: basic,
                          grossSalary: gross,
                          netSalary: Math.max(0, gross - deductions),
                        });
                      }}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">House Rent Allowance (HRA ₹)</label>
                    <input
                      type="number"
                      value={editSalary.hra || 0}
                      onChange={e => {
                        const hra = Number(e.target.value);
                        const basic = editSalary.basicSalary || 0;
                        const allowances = editSalary.allowances || 0;
                        const deductions = editSalary.deductions || 0;
                        const gross = basic + hra + allowances;
                        setEditSalary({
                          ...editSalary,
                          hra,
                          grossSalary: gross,
                          netSalary: Math.max(0, gross - deductions),
                        });
                      }}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Special & Flex Allowances (₹)</label>
                    <input
                      type="number"
                      value={editSalary.allowances || 0}
                      onChange={e => {
                        const allowances = Number(e.target.value);
                        const basic = editSalary.basicSalary || 0;
                        const hra = editSalary.hra || 0;
                        const deductions = editSalary.deductions || 0;
                        const gross = basic + hra + allowances;
                        setEditSalary({
                          ...editSalary,
                          allowances,
                          grossSalary: gross,
                          netSalary: Math.max(0, gross - deductions),
                        });
                      }}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Statutory Deductions (TDS / PF ₹)</label>
                    <input
                      type="number"
                      value={editSalary.deductions || 0}
                      onChange={e => {
                        const deductions = Number(e.target.value);
                        const gross = (editSalary.basicSalary || 0) + (editSalary.hra || 0) + (editSalary.allowances || 0);
                        setEditSalary({
                          ...editSalary,
                          deductions,
                          grossSalary: gross,
                          netSalary: Math.max(0, gross - deductions),
                        });
                      }}
                      className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-3 py-2 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <div className="p-3 bg-[#0a0f1c] border border-slate-800 rounded flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 font-semibold uppercase text-[10px]">Calculated Annual Net:</span>
                    <span className="text-base font-bold font-mono text-emerald-400 ml-2">
                      ₹{editSalary.netSalary?.toLocaleString('en-IN') || 0} INR
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold uppercase text-[10px]">Monthly Net:</span>
                    <span className="text-base font-bold font-mono text-purple-300 ml-2">
                      ₹{Math.round((editSalary.netSalary || 0) / 12).toLocaleString('en-IN')} INR
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* 7. DOCUMENTS TAB */}
            {activeTab === 'documents' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Employee Documents</h3>
                </div>
                <div className="divide-y divide-slate-800/60">
                  {activeEmployee.documents?.map(d => (
                    <div key={d.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-slate-200 block">{d.name}</span>
                        <span className="text-[10px] text-slate-400">{d.type} &bull; {d.size} &bull; {d.uploadDate}</span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">Verified</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Employee List Directory */
        <div className="space-y-4">
          {/* Header Controls */}
          <div className="bg-[#111726] border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-400" />
                  {isAdmin ? 'HR Team Leadership & Management' : 'Employee Workforce Management'}
                </h1>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                  isAdmin ? 'bg-rose-950/80 border-rose-800 text-rose-300' : 'bg-blue-950/80 border-blue-800 text-blue-300'
                }`}>
                  {isAdmin ? 'Admin Scope: HR Staff Only' : 'HR Scope: Employee Workforce'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isAdmin
                  ? 'Executive Admin Portal: Provision, configure, and manage Human Resources personnel exclusively.'
                  : 'HR Operations Portal: Manage and onboard employee workforce across organization departments.'}
              </p>
            </div>

            <button
              id="btn-open-add-employee"
              onClick={handleOpenAddModal}
              className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded border border-purple-500 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              {isAdmin ? 'Add New HR Member' : 'Add New Employee'}
            </button>
          </div>

          {/* Role Policy Banner */}
          <div className="p-3 bg-purple-950/30 border border-purple-800/40 rounded-lg text-xs flex items-start gap-2.5 text-purple-200">
            <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              {isAdmin ? (
                <span>
                  <strong className="text-white">Role Access Boundary:</strong> As System Admin, you can add and manage <strong>only HR team members</strong>. You cannot alter regular employee records or approve employee leaves (those belong to HR managers). All salaries are maintained in Indian Rupees (₹).
                </span>
              ) : (
                <span>
                  <strong className="text-white">Role Access Boundary:</strong> As HR Manager, you can onboard and manage <strong>regular employees</strong> and review their leave requests. Admin and executive accounts are managed by Admin Directors.
                </span>
              )}
            </div>
          </div>

          {/* Status Message */}
          {statusMsg && (
            <div
              className={`p-3 rounded border text-xs flex items-center justify-between ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-950/70 border-emerald-800 text-emerald-300'
                  : 'bg-rose-950/70 border-rose-800 text-rose-300'
              }`}
            >
              <span>{statusMsg.text}</span>
              <button onClick={() => setStatusMsg(null)} className="text-slate-400 hover:text-white text-[10px]">
                Dismiss
              </button>
            </div>
          )}

          {/* Filter Toolbar */}
          <div className="p-3 bg-[#111726] border border-slate-800 rounded-lg grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search name, ID..."
                className="w-full bg-[#0a0f1c] border border-slate-700/80 rounded px-2.5 py-1.5 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <select
                value={departmentFilter}
                onChange={e => setDepartmentFilter(e.target.value)}
                className="w-full bg-[#0a0f1c] border border-slate-700/80 rounded px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              >
                {departments.map(d => (
                  <option key={d} value={d}>
                    Department: {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="w-full bg-[#0a0f1c] border border-slate-700/80 rounded px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className="w-full bg-[#0a0f1c] border border-slate-700/80 rounded px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              >
                <option value="id">Sort by Employee ID</option>
                <option value="name">Sort by Name</option>
                <option value="department">Sort by Department</option>
              </select>
            </div>
          </div>

          {/* Employee Records Table */}
          <div className="bg-[#111726] border border-slate-800 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] text-slate-400 uppercase bg-[#0a0f1c] border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Member</th>
                    <th className="py-2.5 px-3">Employee ID</th>
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3">Designation</th>
                    <th className="py-2.5 px-3">Joining Date</th>
                    <th className="py-2.5 px-3">Net Compensation (INR)</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">
                        Loading records...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">
                        No {isAdmin ? 'HR team members' : 'employees'} found matching filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filtered.map(emp => (
                      <tr key={emp.id} className="hover:bg-slate-800/30 transition">
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <img
                              src={emp.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                              alt={emp.personalDetails.fullName}
                              className="w-7 h-7 rounded-md object-cover border border-slate-700"
                            />
                            <div>
                              <span className="font-semibold text-slate-100 block">{emp.personalDetails.fullName}</span>
                              <span className="text-[10px] text-slate-400 font-mono">{emp.personalDetails.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-medium text-purple-300">{emp.employeeId}</td>
                        <td className="py-2.5 px-3 text-slate-300">{emp.jobDetails.department}</td>
                        <td className="py-2.5 px-3 text-slate-400">{emp.jobDetails.designation}</td>
                        <td className="py-2.5 px-3 text-slate-400 font-mono">{emp.jobDetails.joiningDate}</td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-emerald-400">
                          ₹{emp.salaryDetails?.netSalary?.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusBadge status={emp.active ? 'Active' : 'Inactive'} size="sm" />
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => selectEmployee(emp)}
                              className="px-2.5 py-1 text-[11px] font-medium text-purple-300 bg-purple-950/60 hover:bg-purple-900/80 border border-purple-800/60 rounded inline-flex items-center gap-1 cursor-pointer transition shadow-xs"
                            >
                              <Eye className="w-3 h-3" />
                              View / Edit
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
        </div>
      )}

      {/* Add Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-xl bg-[#0f172a] border border-slate-700/80 rounded-lg shadow-2xl overflow-hidden my-8">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#141e33] border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-slate-200">
                  {isAdmin ? 'Onboard New HR Team Member' : 'Onboard New Employee'}
                </h3>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-indigo-950/50 border border-indigo-800/60 rounded-lg text-[11px] text-indigo-200 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-indigo-300">
                  <span>Authorized Corporate Provisioning</span>
                </div>
                <p>
                  Company email <code className="text-purple-300 font-mono bg-purple-950/60 px-1 py-0.5 rounded">@dayflow.com</code> is auto-provisioned. Once created, provide this corporate email to the new member. They will visit the login page and use <strong>First-Time Onboarding</strong> to securely set their password and activate their account.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Employee ID</label>
                  <input
                    type="text"
                    required
                    value={newEmpId}
                    onChange={e => setNewEmpId(e.target.value)}
                    className="w-full bg-[#111827] border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Assigned Role</label>
                  <input
                    type="text"
                    disabled
                    value={isAdmin ? 'HR (Human Resources Manager)' : 'EMPLOYEE (Staff Member)'}
                    className="w-full bg-[#0a0f1c] border border-slate-700/60 rounded px-2.5 py-1.5 text-slate-400 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={e => handleNameChange(e.target.value)}
                    placeholder={isAdmin ? "e.g. Priya Sharma" : "e.g. Rahul Verma"}
                    className="w-full bg-[#111827] border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Corporate Email (Auto-Generated)
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={e => {
                      setNewEmail(e.target.value);
                      setIsEmailCustom(true);
                    }}
                    placeholder="name@dayflow.com"
                    className="w-full bg-[#111827] border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Department</label>
                  <input
                    type="text"
                    required
                    value={newDept}
                    onChange={e => setNewDept(e.target.value)}
                    placeholder={isAdmin ? "Human Resources" : "Engineering"}
                    className="w-full bg-[#111827] border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Designation</label>
                  <input
                    type="text"
                    required
                    value={newDesig}
                    onChange={e => setNewDesig(e.target.value)}
                    placeholder={isAdmin ? "HR Talent Partner" : "Senior Software Engineer"}
                    className="w-full bg-[#111827] border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Annual Basic Salary (₹ INR/yr)</label>
                  <input
                    type="number"
                    required
                    value={newBasicSal}
                    onChange={e => setNewBasicSal(Number(e.target.value))}
                    className="w-full bg-[#111827] border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Est. Net: ₹{Math.round((newBasicSal * 1.48) / 12).toLocaleString('en-IN')} / month
                  </span>
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={e => setNewPhone(e.target.value)}
                    className="w-full bg-[#111827] border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="btn-submit-create-employee"
                  className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded border border-purple-500 cursor-pointer"
                >
                  {isAdmin ? 'Register HR Member' : 'Register Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
