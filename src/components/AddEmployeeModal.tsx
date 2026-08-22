import React, { useState, useEffect } from 'react';
import {
  X,
  UserPlus,
  Mail,
  User,
  Phone,
  Calendar,
  Briefcase,
  Building,
  DollarSign,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Sparkles,
  Lock,
  MapPin,
  FileCheck,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { UserRole, EmploymentType } from '../types.ts';
import { generateCompanyEmail, formatINR } from '../utils/formatters.ts';

interface AddEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEmployeeAdded: () => void;
  existingCount?: number;
}

export const AddEmployeeModal: React.FC<AddEmployeeModalProps> = ({
  isOpen,
  onClose,
  onEmployeeAdded,
  existingCount = 6,
}) => {
  // Auto-generate next Employee ID
  const defaultEmpId = `EMP-${1000 + existingCount + Math.floor(Math.random() * 10)}`;

  const [employeeId, setEmployeeId] = useState(defaultEmpId);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [isCustomEmail, setIsCustomEmail] = useState(false);
  const [role, setRole] = useState<UserRole>('EMPLOYEE');

  // Contact & Personal
  const [phone, setPhone] = useState('+91 98765 43210');
  const [dateOfBirth, setDateOfBirth] = useState('1996-05-20');
  const [gender, setGender] = useState('Male');
  const [address, setAddress] = useState('Bengaluru, Karnataka, India');
  const [emergencyContact, setEmergencyContact] = useState('Parent / Spouse (+91 98123 45678)');

  // Job Details
  const [department, setDepartment] = useState('Engineering');
  const [designation, setDesignation] = useState('Software Engineer');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full-time');
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().substring(0, 10));
  const [reportingManager, setReportingManager] = useState('Sarah Jenkins');
  const [workLocation, setWorkLocation] = useState('Bengaluru HQ');
  const [shift, setShift] = useState('General Shift (09:00 - 18:00)');

  // Salary Details (in Indian Rupees ₹)
  const [annualBasic, setAnnualBasic] = useState<number>(600000); // ₹6,00,000 /yr
  const [paymentMethod, setPaymentMethod] = useState('Direct Bank Transfer (NEFT/IMPS)');
  const [bankAccountNumber, setBankAccountNumber] = useState('•••• •••• •••• 5590');

  // Modal UI State
  const [activeStep, setActiveStep] = useState<'form' | 'success'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    email: string;
    employeeId: string;
    tempPassword: string;
    role: string;
    annualCTC: number;
    monthlyNet: number;
  } | null>(null);

  // Auto-generate company email when fullName changes (unless manually customized)
  useEffect(() => {
    if (!isCustomEmail && fullName.trim()) {
      const generated = generateCompanyEmail(fullName);
      setEmail(generated);
    }
  }, [fullName, isCustomEmail]);

  // Salary calculations in INR
  const hra = Math.round(annualBasic * 0.3); // 30% HRA
  const allowances = Math.round(annualBasic * 0.15); // 15% allowances
  const deductions = Math.round(annualBasic * 0.1); // 10% PF & Tax
  const grossSalary = annualBasic + hra + allowances;
  const netSalary = grossSalary - deductions;
  const monthlyTakeHome = Math.round(netSalary / 12);
  const monthlyGross = Math.round(grossSalary / 12);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !employeeId.trim()) {
      setError('Please fill in all mandatory fields.');
      return;
    }

    if (!email.toLowerCase().endsWith('@dayflow.com')) {
      setError('Corporate Email must end with @dayflow.com for workplace authentication.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await api.createEmployee({
        employeeId: employeeId.trim(),
        role,
        personalDetails: {
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone,
          address,
          dateOfBirth,
          gender,
          emergencyContact,
        },
        jobDetails: {
          department,
          designation,
          joiningDate,
          employmentType,
          reportingManager,
          workLocation,
          shift,
        },
        salaryDetails: {
          basicSalary: annualBasic,
          hra,
          allowances,
          deductions,
          grossSalary,
          netSalary,
          currency: 'INR',
          paymentMethod,
          bankAccountNumber,
        },
      });

      // Default temporary password provisioned for new hires
      const tempPass = 'Dayflow@2026';

      setCreatedCredentials({
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        employeeId: employeeId.trim(),
        tempPassword: tempPass,
        role,
        annualCTC: grossSalary,
        monthlyNet: monthlyTakeHome,
      });

      setActiveStep('success');
      onEmployeeAdded();
    } catch (err: any) {
      setError(err.message || 'Failed to register new employee.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCredentials = () => {
    if (!createdCredentials) return;
    const text = `DAYFLOW HRMS - Official Employee Credentials
Employee Name: ${createdCredentials.name}
Employee ID: ${createdCredentials.employeeId}
Official Corporate Email: ${createdCredentials.email}
Default Password: ${createdCredentials.tempPassword}
System Role: ${createdCredentials.role}
Portal URL: http://localhost:3000

*Notice: Employees must log in exclusively using this corporate email address (@dayflow.com).`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleResetForm = () => {
    setActiveStep('form');
    setFullName('');
    setEmail('');
    setIsCustomEmail(false);
    setEmployeeId(`EMP-${1000 + existingCount + Math.floor(Math.random() * 20)}`);
    setCreatedCredentials(null);
    setError(null);
    onClose();
  };

  return (
    <div
      id="add-employee-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-xs overflow-y-auto"
    >
      <div
        id="add-employee-modal-container"
        className="w-full max-w-2xl bg-[#0f172a] border border-divider-strong/80 rounded-lg shadow-2xl overflow-hidden my-6 text-xs text-primary"
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#141e33] border-b border-divider">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-purple-600/30 border border-purple-500/50 flex items-center justify-center text-purple-300">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-primary">
                {activeStep === 'form' ? 'Add & Provision New Employee' : 'Employee Successfully Provisioned'}
              </h3>
              <p className="text-[10px] text-subtle">
                {activeStep === 'form'
                  ? 'HR & Admin Dashboard • Auto-generates corporate email & INR salary structure'
                  : 'Corporate workplace access granted • Share credentials with employee'}
              </p>
            </div>
          </div>
          <button
            onClick={handleResetForm}
            className="text-subtle hover:text-primary-strong p-1 rounded hover:bg-surface-raised transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STEP 1: REGISTRATION FORM */}
        {activeStep === 'form' && (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
            {error && (
              <div className="p-3 bg-rose-950/80 border border-rose-800/80 rounded text-rose-300 text-xs">
                <span className="font-bold">Error:</span> {error}
              </div>
            )}

            {/* SECTION 1: IDENTITY & AUTO-GENERATED CORPORATE EMAIL */}
            <div className="bg-[#111827] border border-slate-300/80 dark:border-divider/80 rounded-lg p-3.5 space-y-3">
              <div className="flex items-center justify-between border-b border-divider pb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  1. Identity & Corporate Login
                </span>
                <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Auto-Generated Email
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted font-medium mb-1">
                    Full Legal Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="e.g. Rohit Sharma"
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 text-primary placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-muted font-medium">
                      Corporate Email (@dayflow.com) <span className="text-rose-400">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCustomEmail(!isCustomEmail)}
                      className="text-[10px] text-purple-400 hover:text-purple-300 underline"
                    >
                      {isCustomEmail ? 'Auto-generate' : 'Customize'}
                    </button>
                  </div>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => {
                        setEmail(e.target.value);
                        setIsCustomEmail(true);
                      }}
                      placeholder="rohit.sharma@dayflow.com"
                      className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 pl-8 font-mono text-purple-200 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-muted font-medium mb-1">
                    Employee ID <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={employeeId}
                    onChange={e => setEmployeeId(e.target.value)}
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 font-mono text-primary focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-muted font-medium mb-1">Account Role</label>
                  <select
                    value={role}
                    onChange={e => setRole(e.target.value as UserRole)}
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 text-primary focus:outline-none focus:border-purple-500"
                  >
                    <option value="EMPLOYEE">Standard Employee</option>
                    <option value="MANAGER">Team Lead / Project Manager</option>
                    <option value="HR">HR Specialist</option>
                    <option value="ADMIN">System Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-muted font-medium mb-1">Mobile Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 text-primary focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Login Notice Banner */}
              <div className="p-2 bg-purple-950/40 border border-purple-900/60 rounded flex items-center justify-between text-[11px] text-purple-200">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-purple-400" />
                  Login Requirement: Employees can sign in exclusively using this corporate email address.
                </span>
                <span className="font-mono font-bold text-muted">Default Pass: Dayflow@2026</span>
              </div>
            </div>

            {/* SECTION 2: JOB & ORGANIZATION */}
            <div className="bg-[#111827] border border-slate-300/80 dark:border-divider/80 rounded-lg p-3.5 space-y-3">
              <div className="flex items-center justify-between border-b border-divider pb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-300 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" />
                  2. Job & Position Details
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-muted font-medium mb-1">Department</label>
                  <select
                    value={department}
                    onChange={e => setDepartment(e.target.value)}
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 text-primary focus:outline-none focus:border-purple-500"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Human Resources">Human Resources</option>
                    <option value="Cloud & Infrastructure">Cloud & Infrastructure</option>
                    <option value="Design & Product">Design & Product</option>
                    <option value="DevOps & Security">DevOps & Security</option>
                    <option value="Sales & Marketing">Sales & Marketing</option>
                    <option value="Finance & Operations">Finance & Operations</option>
                    <option value="Operations">Operations</option>
                  </select>
                </div>

                <div>
                  <label className="block text-muted font-medium mb-1">Designation</label>
                  <input
                    type="text"
                    required
                    value={designation}
                    onChange={e => setDesignation(e.target.value)}
                    placeholder="e.g. Senior Frontend Engineer"
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 text-primary focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-muted font-medium mb-1">Employment Type</label>
                  <select
                    value={employmentType}
                    onChange={e => setEmploymentType(e.target.value as EmploymentType)}
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 text-primary focus:outline-none focus:border-purple-500"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Internship">Internship</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-muted font-medium mb-1">Date of Joining</label>
                  <input
                    type="date"
                    value={joiningDate}
                    onChange={e => setJoiningDate(e.target.value)}
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 text-primary focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-muted font-medium mb-1">Work Location</label>
                  <input
                    type="text"
                    value={workLocation}
                    onChange={e => setWorkLocation(e.target.value)}
                    placeholder="Bengaluru HQ / Hybrid / Remote"
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 text-primary focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-muted font-medium mb-1">Reporting Manager</label>
                  <input
                    type="text"
                    value={reportingManager}
                    onChange={e => setReportingManager(e.target.value)}
                    placeholder="Sarah Jenkins"
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 text-primary focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 3: SALARY & COMPENSATION IN INDIAN RUPEES (INR ₹) */}
            <div className="bg-[#111827] border border-slate-300/80 dark:border-divider/80 rounded-lg p-3.5 space-y-3">
              <div className="flex items-center justify-between border-b border-divider pb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <span className="font-serif font-bold text-sm leading-none">₹</span>
                  3. Compensation Structure (Indian Rupees - INR)
                </span>
                <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800">
                  Currency: INR (₹)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-muted font-medium mb-1">
                    Annual Base Salary (₹/year) <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1.5 font-bold text-subtle">₹</span>
                    <input
                      type="number"
                      required
                      step="10000"
                      min="100000"
                      value={annualBasic}
                      onChange={e => setAnnualBasic(Number(e.target.value))}
                      className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 pl-7 font-mono font-semibold text-emerald-300 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-muted font-medium mb-1">Payment Method</label>
                  <input
                    type="text"
                    value={paymentMethod}
                    onChange={e => setPaymentMethod(e.target.value)}
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 text-primary focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-muted font-medium mb-1">Bank Account Number</label>
                  <input
                    type="text"
                    value={bankAccountNumber}
                    onChange={e => setBankAccountNumber(e.target.value)}
                    className="w-full bg-surface border border-divider-strong rounded px-2.5 py-1.5 font-mono text-primary focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Real-time INR Breakdown Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-300/80 dark:border-divider/80 text-left">
                <div className="p-2 bg-surface rounded border border-divider">
                  <span className="text-[10px] text-subtle block">House Rent (HRA 30%)</span>
                  <span className="font-mono font-medium text-secondary">{formatINR(hra)}/yr</span>
                </div>
                <div className="p-2 bg-surface rounded border border-divider">
                  <span className="text-[10px] text-subtle block">Allowances (15%)</span>
                  <span className="font-mono font-medium text-secondary">{formatINR(allowances)}/yr</span>
                </div>
                <div className="p-2 bg-surface rounded border border-divider">
                  <span className="text-[10px] text-subtle block">Deductions (PF/Tax 10%)</span>
                  <span className="font-mono font-medium text-amber-300">{formatINR(deductions)}/yr</span>
                </div>
                <div className="p-2 bg-emerald-950/40 rounded border border-emerald-800/80">
                  <span className="text-[10px] text-emerald-400 block font-semibold">Monthly Take-Home (Net)</span>
                  <span className="font-mono font-bold text-emerald-300">{formatINR(monthlyTakeHome)}/mo</span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-divider">
              <button
                type="button"
                onClick={handleResetForm}
                className="px-3 py-1.5 bg-surface-raised hover:bg-surface-elevated text-muted rounded border border-divider-strong cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="btn-submit-add-employee"
                disabled={loading}
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-primary-strong font-semibold rounded border border-purple-500 cursor-pointer transition flex items-center gap-1.5 shadow-md"
              >
                {loading ? (
                  <span className="inline-block animate-spin mr-1">◌</span>
                ) : (
                  <UserPlus className="w-3.5 h-3.5" />
                )}
                {loading ? 'Registering...' : 'Complete Registration & Provision'}
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: SUCCESS & CREDENTIALS SUMMARY DISPATCH */}
        {activeStep === 'success' && createdCredentials && (
          <div className="p-6 space-y-5 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-900/60 border border-emerald-700 flex items-center justify-center text-emerald-400 mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <h4 className="text-base font-bold text-primary">
                {createdCredentials.name} Registered Successfully
              </h4>
              <p className="text-xs text-subtle mt-1">
                Corporate employee workspace and credentials have been active in Dayflow HRMS.
              </p>
            </div>

            {/* Copyable Credentials Card */}
            <div className="max-w-md mx-auto p-4 bg-[#111827] border border-purple-800/80 rounded-lg text-left space-y-2.5 font-sans">
              <div className="flex items-center justify-between border-b border-divider pb-2">
                <span className="text-[11px] font-bold text-purple-300 uppercase tracking-wider flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                  Employee Login Credentials
                </span>
                <span className="px-1.5 py-0.5 text-[9px] font-mono bg-purple-950 border border-purple-800 text-purple-300 rounded">
                  {createdCredentials.role}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between py-0.5">
                  <span className="text-subtle">Employee ID:</span>
                  <span className="font-mono font-bold text-primary">{createdCredentials.employeeId}</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-subtle">Official Login Email:</span>
                  <span className="font-mono font-bold text-purple-300">{createdCredentials.email}</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-subtle">Default Password:</span>
                  <span className="font-mono font-bold text-emerald-400">{createdCredentials.tempPassword}</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-subtle">Annual Gross CTC:</span>
                  <span className="font-mono font-bold text-primary">{formatINR(createdCredentials.annualCTC)}/yr</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-subtle">Monthly Take-Home:</span>
                  <span className="font-mono font-bold text-emerald-400">{formatINR(createdCredentials.monthlyNet)}/mo</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-300/80 dark:border-divider/80 text-[10px] text-subtle flex items-center gap-1">
                <span>🔐</span>
                <span>Employee must sign in with this exact corporate email address.</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={handleCopyCredentials}
                id="btn-copy-credentials"
                className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-primary-strong font-medium text-xs rounded border border-purple-500 transition flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? 'Credentials Copied to Clipboard!' : 'Copy Credentials to Clipboard'}
              </button>
              <button
                onClick={handleResetForm}
                className="px-3.5 py-2 bg-surface-raised hover:bg-surface-elevated text-secondary font-medium text-xs rounded border border-divider-strong transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
