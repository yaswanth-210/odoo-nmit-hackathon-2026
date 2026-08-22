import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Search,
  Edit2,
  FileText,
  CreditCard,
  Building,
  TrendingUp,
  X,
  Save,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { Employee, PayrollRecord } from '../types.ts';
import { StatCard } from '../components/StatCard.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { SalarySlipModal } from '../components/SalarySlipModal.tsx';

export const AdminPayroll: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrollSummary, setPayrollSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');

  // Edit Salary Modal
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [editBasic, setEditBasic] = useState(0);
  const [editHra, setEditHra] = useState(0);
  const [editAllowances, setEditAllowances] = useState(0);
  const [editDeductions, setEditDeductions] = useState(0);
  const [saving, setSaving] = useState(false);

  // Salary Slip Modal
  const [viewingRecord, setViewingRecord] = useState<PayrollRecord | null>(null);
  const [viewingEmployee, setViewingEmployee] = useState<Employee | null>(null);
  const [isSlipOpen, setIsSlipOpen] = useState(false);

  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchPayrollData = async () => {
    setLoading(true);
    try {
      const [empData, payData] = await Promise.all([
        api.getEmployees(),
        api.getAllPayroll(),
      ]);
      setEmployees(empData);
      setPayrollSummary(payData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayrollData();
  }, []);

  const openEditModal = (emp: Employee) => {
    setEditingEmployee(emp);
    const sal = emp.salaryDetails;
    setEditBasic(sal.basicSalary);
    setEditHra(sal.hra);
    setEditAllowances(sal.allowances);
    setEditDeductions(sal.deductions);
  };

  const handleSaveSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    setSaving(true);
    try {
      const gross = editBasic + editHra + editAllowances;
      const net = Math.max(0, gross - editDeductions);

      await api.updateSalary(editingEmployee.employeeId, {
        basicSalary: editBasic,
        hra: editHra,
        allowances: editAllowances,
        deductions: editDeductions,
        grossSalary: gross,
        netSalary: net,
        currency: 'USD',
      });

      setStatusMsg({
        text: `Salary structure updated for ${editingEmployee.personalDetails.fullName}. Notification dispatched.`,
        type: 'success',
      });
      setEditingEmployee(null);
      fetchPayrollData();
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'Failed to update salary', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleOpenSlip = (emp: Employee) => {
    // Construct or pick record for August 2026
    const record: PayrollRecord = {
      id: `pay_${emp.employeeId}_2026_08`,
      employeeId: emp.employeeId,
      employeeName: emp.personalDetails.fullName,
      department: emp.jobDetails.department,
      designation: emp.jobDetails.designation,
      payPeriod: 'August 2026',
      basicSalary: emp.salaryDetails.basicSalary,
      hra: emp.salaryDetails.hra,
      allowances: emp.salaryDetails.allowances,
      deductions: emp.salaryDetails.deductions,
      grossSalary: emp.salaryDetails.grossSalary,
      netSalary: emp.salaryDetails.netSalary,
      paymentDate: '2026-08-31',
      status: 'Paid',
      updatedBy: 'System Payroll',
      createdAt: '2026-08-01T00:00:00.000Z',
    };
    setViewingRecord(record);
    setViewingEmployee(emp);
    setIsSlipOpen(true);
  };

  const departments = ['All', ...Array.from(new Set(employees.map(e => e.jobDetails.department)))];

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch =
      emp.personalDetails.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.jobDetails.designation.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = departmentFilter === 'All' || emp.jobDetails.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  const totalMonthlyNet = employees.reduce((sum, e) => sum + (e.salaryDetails.netSalary / 12), 0);
  const totalMonthlyGross = employees.reduce((sum, e) => sum + (e.salaryDetails.grossSalary / 12), 0);
  const totalMonthlyDeductions = employees.reduce((sum, e) => sum + (e.salaryDetails.deductions / 12), 0);

  const calcGross = editBasic + editHra + editAllowances;
  const calcNet = Math.max(0, calcGross - editDeductions);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#111726] border border-divider rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-sm font-bold text-primary uppercase tracking-wider flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-purple-400" />
            Workforce Payroll & Compensation Control
          </h1>
          <p className="text-[11px] text-subtle mt-0.5">
            Configure employee compensation bands, generate slips, and monitor organizational expenditures.
          </p>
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

      {/* Payroll Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <StatCard
          title="Monthly Net Disbursement"
          value={`$${Math.round(totalMonthlyNet).toLocaleString()}`}
          subtitle="Net Take-Home payout"
          icon={DollarSign}
          iconColor="text-emerald-400"
          badge={{ text: 'Disbursed', type: 'success' }}
        />
        <StatCard
          title="Monthly Gross Expenditure"
          value={`$${Math.round(totalMonthlyGross).toLocaleString()}`}
          subtitle="Total company cost"
          icon={Building}
          iconColor="text-purple-400"
          badge={{ text: 'Gross', type: 'purple' }}
        />
        <StatCard
          title="Monthly Tax & Deductions"
          value={`$${Math.round(totalMonthlyDeductions).toLocaleString()}`}
          subtitle="TDS & benefits withholding"
          icon={CreditCard}
          iconColor="text-amber-400"
          badge={{ text: 'Withholding', type: 'warning' }}
        />
        <StatCard
          title="Active Payroll Accounts"
          value={employees.length}
          subtitle="Verified direct deposits"
          icon={TrendingUp}
          iconColor="text-blue-400"
          badge={{ text: '100% Active', type: 'neutral' }}
        />
      </div>

      {/* Filters Toolbar */}
      <div className="p-3 bg-[#111726] border border-divider rounded-lg grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search employee name or ID..."
            className="w-full bg-surface border border-divider-strong/80 rounded px-2.5 py-1.5 pl-8 text-xs text-primary placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div>
          <select
            value={departmentFilter}
            onChange={e => setDepartmentFilter(e.target.value)}
            className="w-full bg-surface border border-divider-strong/80 rounded px-2.5 py-1.5 text-xs text-primary focus:outline-none focus:border-purple-500"
          >
            {departments.map(d => (
              <option key={d} value={d}>
                Department: {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="bg-[#111726] border border-divider rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-[#0d1322] border-b border-divider flex items-center justify-between">
          <span className="text-xs font-bold text-secondary uppercase tracking-wider">
            Employee Salary Master ({filteredEmployees.length})
          </span>
          <span className="text-[11px] text-subtle font-mono">Currency: USD</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] text-subtle uppercase bg-surface border-b border-divider">
              <tr>
                <th className="py-2.5 px-3">Employee</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Basic ($)</th>
                <th className="py-2.5 px-3">HRA / Allowances ($)</th>
                <th className="py-2.5 px-3">Deductions ($)</th>
                <th className="py-2.5 px-3">Annual Gross ($)</th>
                <th className="py-2.5 px-3">Annual Net ($)</th>
                <th className="py-2.5 px-3">Monthly Net ($)</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    Loading payroll master...
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No employees matching filter criteria.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map(emp => {
                  const sal = emp.salaryDetails;
                  const monthlyTakeHome = (sal.netSalary / 12).toFixed(2);
                  return (
                    <tr key={emp.id} className="hover:bg-surface-raised/30 transition">
                      <td className="py-2.5 px-3">
                        <div>
                          <span className="font-semibold text-secondary block">{emp.personalDetails.fullName}</span>
                          <span className="text-[10px] font-mono text-purple-300">{emp.employeeId}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-muted">{emp.jobDetails.department}</td>
                      <td className="py-2.5 px-3 font-mono text-muted">${sal.basicSalary.toLocaleString()}</td>
                      <td className="py-2.5 px-3 font-mono text-muted">
                        ${(sal.hra + sal.allowances).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-amber-300">${sal.deductions.toLocaleString()}</td>
                      <td className="py-2.5 px-3 font-mono text-primary font-medium">
                        ${sal.grossSalary.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-emerald-400">
                        ${sal.netSalary.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-purple-300">${monthlyTakeHome}</td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(emp)}
                            className="px-2 py-1 text-[11px] font-medium text-muted bg-surface-raised hover:bg-surface-elevated border border-divider-strong rounded inline-flex items-center gap-1 cursor-pointer transition"
                            title="Edit Salary Structure"
                          >
                            <Edit2 className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleOpenSlip(emp)}
                            className="px-2 py-1 text-[11px] font-medium text-purple-300 bg-purple-950/60 hover:bg-purple-900/80 border border-purple-800/60 rounded inline-flex items-center gap-1 cursor-pointer transition shadow-xs"
                            title="Generate Salary Slip"
                          >
                            <FileText className="w-3 h-3" />
                            Slip
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Salary Modal */}
      {editingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#0f172a] border border-divider-strong/80 rounded-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#141e33] border-b border-divider">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-secondary">
                  Edit Remuneration ({editingEmployee.personalDetails.fullName})
                </h3>
              </div>
              <button onClick={() => setEditingEmployee(null)} className="text-subtle hover:text-primary-strong p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSalary} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted font-medium mb-1">Basic Salary ($/yr)</label>
                  <input
                    type="number"
                    required
                    value={editBasic}
                    onChange={e => setEditBasic(Number(e.target.value))}
                    className="w-full bg-[#111827] border border-divider-strong rounded px-2.5 py-1.5 text-primary font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-muted font-medium mb-1">HRA ($/yr)</label>
                  <input
                    type="number"
                    required
                    value={editHra}
                    onChange={e => setEditHra(Number(e.target.value))}
                    className="w-full bg-[#111827] border border-divider-strong rounded px-2.5 py-1.5 text-primary font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted font-medium mb-1">Allowances ($/yr)</label>
                  <input
                    type="number"
                    required
                    value={editAllowances}
                    onChange={e => setEditAllowances(Number(e.target.value))}
                    className="w-full bg-[#111827] border border-divider-strong rounded px-2.5 py-1.5 text-primary font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-muted font-medium mb-1">Deductions ($/yr)</label>
                  <input
                    type="number"
                    required
                    value={editDeductions}
                    onChange={e => setEditDeductions(Number(e.target.value))}
                    className="w-full bg-[#111827] border border-divider-strong rounded px-2.5 py-1.5 text-primary font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Live dynamic recalculation view */}
              <div className="p-3 bg-surface border border-divider rounded space-y-1.5">
                <div className="flex justify-between text-subtle">
                  <span>Gross Salary:</span>
                  <span className="font-mono text-purple-300 font-bold">${calcGross.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-subtle">
                  <span>Net Annual Salary:</span>
                  <span className="font-mono text-emerald-400 font-bold">${calcNet.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-subtle">
                  <span>Monthly Take-Home:</span>
                  <span className="font-mono text-primary font-bold">${(calcNet / 12).toFixed(2)}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-divider">
                <button
                  type="button"
                  onClick={() => setEditingEmployee(null)}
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
                  {saving ? 'Updating...' : 'Save & Dispatch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Salary Slip Modal */}
      {viewingRecord && viewingEmployee && (
        <SalarySlipModal
          isOpen={isSlipOpen}
          onClose={() => setIsSlipOpen(false)}
          record={viewingRecord}
          employee={viewingEmployee}
        />
      )}
    </div>
  );
};
