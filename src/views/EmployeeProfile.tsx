import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  Briefcase,
  CreditCard,
  FileText,
  Save,
  CheckCircle2,
  Upload,
  ExternalLink,
  ShieldAlert,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Lock,
  ShieldCheck,
  Camera,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { formatINR } from '../utils/formatters.ts';
import { EmailVerificationModal } from '../components/EmailVerificationModal.tsx';
import { directSaveEmployeeToFirestore } from '../services/firebase.ts';

export const EmployeeProfile: React.FC = () => {
  const { user, employee, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'personal' | 'job' | 'salary' | 'documents'>('personal');
  const [isVerifModalOpen, setIsVerifModalOpen] = useState(false);

  // Editable fields for employee
  const [phone, setPhone] = useState(employee?.personalDetails.phone || '');
  const [address, setAddress] = useState(employee?.personalDetails.address || '');
  const [emergencyContact, setEmergencyContact] = useState(employee?.personalDetails.emergencyContact || '');
  const [profilePicture, setProfilePicture] = useState(employee?.profilePicture || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Convert chosen file to base64 data URL
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please choose an image file (JPG, PNG, GIF, WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage('Image must be smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setProfilePicture(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Document upload simulation
  const [newDocName, setNewDocName] = useState('');
  const [newDocType, setNewDocType] = useState('Certificate');
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (employee) {
      setPhone(employee.personalDetails.phone || '');
      setAddress(employee.personalDetails.address || '');
      setEmergencyContact(employee.personalDetails.emergencyContact || '');
      setProfilePicture(employee.profilePicture || '');
    }
  }, [employee]);

  if (!employee) return null;

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const updated = await api.updateEmployee(employee.employeeId, {
        profilePicture,
        personalDetails: {
          ...employee.personalDetails,
          phone,
          address,
          emergencyContact,
        },
      });
      // Directly persist to live Firestore
      await directSaveEmployeeToFirestore(updated, user?.role);
      await refreshUser();
      setSuccessMessage('Profile information updated and saved directly to Firestore.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim()) return;

    setSaving(true);
    try {
      const newDoc = {
        id: `doc_${Date.now()}`,
        name: newDocName.endsWith('.pdf') ? newDocName : `${newDocName}.pdf`,
        type: newDocType,
        uploadDate: new Date().toISOString().substring(0, 10),
        size: `${(Math.random() * 2 + 0.5).toFixed(1)} MB`,
      };

      const updatedDocs = [...(employee.documents || []), newDoc];
      const updated = await api.updateEmployee(employee.employeeId, {
        documents: updatedDocs,
      });
      // Directly persist to live Firestore
      await directSaveEmployeeToFirestore(updated, user?.role);
      await refreshUser();
      setNewDocName('');
      setSuccessMessage('Document uploaded and saved to Firestore.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to add document.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Banner with Profile Card */}
      <div className="bg-[#111726] border border-slate-800 rounded-lg p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
            <img
              src={profilePicture || employee.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
              alt={employee.personalDetails.fullName}
              className="w-16 h-16 rounded-md object-cover border-2 border-purple-500/50 shadow-md"
            />
            {/* Camera overlay on hover */}
            <div className="absolute inset-0 bg-black/50 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="w-5 h-5 text-white" />
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageFileChange}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-100">{employee.personalDetails.fullName}</h1>
              <span className="px-2 py-0.5 text-xs font-mono font-medium bg-purple-950/80 border border-purple-800 text-purple-300 rounded">
                {employee.employeeId}
              </span>
            </div>
            <p className="text-xs text-slate-300 font-medium mt-0.5">
              {employee.jobDetails.designation} &bull; {employee.jobDetails.department}
            </p>
            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
              <Mail className="w-3 h-3 text-slate-500" /> {employee.personalDetails.email}
              <span>&bull;</span>
              <Phone className="w-3 h-3 text-slate-500" /> {employee.personalDetails.phone}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge status={employee.active ? 'Active' : 'Inactive'} size="md" />
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-800 flex items-center gap-2 bg-[#0c1220] p-1.5 rounded-t-lg">
        <button
          onClick={() => setActiveTab('personal')}
          className={`px-3 py-1.5 text-xs font-medium rounded transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'personal'
              ? 'bg-purple-950/80 text-purple-300 border border-purple-800'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Personal Details
        </button>

        <button
          onClick={() => setActiveTab('job')}
          className={`px-3 py-1.5 text-xs font-medium rounded transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'job'
              ? 'bg-purple-950/80 text-purple-300 border border-purple-800'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          Job Information
        </button>

        <button
          onClick={() => setActiveTab('salary')}
          className={`px-3 py-1.5 text-xs font-medium rounded transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'salary'
              ? 'bg-purple-950/80 text-purple-300 border border-purple-800'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          Salary Structure (Read-Only)
        </button>

        <button
          onClick={() => setActiveTab('documents')}
          className={`px-3 py-1.5 text-xs font-medium rounded transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'documents'
              ? 'bg-purple-950/80 text-purple-300 border border-purple-800'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Documents ({employee.documents?.length || 0})
        </button>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs rounded flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 bg-rose-950/80 border border-rose-800 text-rose-300 text-xs rounded">
          {errorMessage}
        </div>
      )}

      {/* Tab Content */}
      <div className="bg-[#111726] border border-slate-800 rounded-b-lg p-5">
        {/* PERSONAL DETAILS TAB */}
        {activeTab === 'personal' && (
          <form onSubmit={handleSavePersonal} className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Personal Information</h3>
                <p className="text-[11px] text-slate-400">Employees can update contact phone, address, and profile photo.</p>
              </div>
              <button
                type="submit"
                id="btn-save-personal-profile"
                disabled={saving}
                className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium rounded border border-purple-500 transition flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Full Legal Name</label>
                <input
                  type="text"
                  disabled
                  value={employee.personalDetails.fullName}
                  className="w-full bg-[#0a0f1c] border border-slate-800 rounded px-3 py-2 text-slate-300 cursor-not-allowed opacity-80"
                />
                <span className="text-[10px] text-slate-500">Legal name modifications must be requested through HR.</span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-slate-400">Corporate Email (Firebase Synced)</label>
                  {user?.emailVerified ? (
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-800">
                      <CheckCircle2 className="w-3 h-3" />
                      Firebase Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsVerifModalOpen(true)}
                      className="flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-950/80 hover:bg-amber-900/80 px-2 py-0.5 rounded border border-amber-800 cursor-pointer transition"
                    >
                      <ShieldAlert className="w-3 h-3" />
                      Verify via OTP
                    </button>
                  )}
                </div>
                <input
                  type="email"
                  disabled
                  value={employee.personalDetails.email}
                  className="w-full bg-[#0a0f1c] border border-slate-800 rounded px-3 py-2 text-slate-300 cursor-not-allowed opacity-80"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Phone Number (Editable)</label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full bg-[#0d1322] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Emergency Contact (Editable)</label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={e => setEmergencyContact(e.target.value)}
                  placeholder="Name (+91 98765 43210)"
                  className="w-full bg-[#0d1322] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-slate-300 font-medium mb-1">Residential Address (Editable)</label>
                <input
                  type="text"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  className="w-full bg-[#0d1322] border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Date of Birth</label>
                <input
                  type="text"
                  disabled
                  value={employee.personalDetails.dateOfBirth}
                  className="w-full bg-[#0a0f1c] border border-slate-800 rounded px-3 py-2 text-slate-300 cursor-not-allowed opacity-80"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Profile Photo</label>
                <div className="flex items-center gap-3">
                  <img
                    src={profilePicture || employee.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                    alt="Preview"
                    className="w-12 h-12 rounded-md object-cover border border-slate-700"
                  />
                  <div className="flex-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 px-3 py-2 bg-purple-900/50 hover:bg-purple-800/60 border border-purple-700 text-purple-200 text-xs rounded transition cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Choose Photo from Device
                    </button>
                    <p className="text-[10px] text-slate-500 mt-1">JPG, PNG, WebP · Max 2 MB</p>
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* JOB INFORMATION TAB */}
        {activeTab === 'job' && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-slate-800">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Job & Organization Profile</h3>
              <p className="text-[11px] text-slate-400">Positioning, department assignments, and workplace policy data.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-[#0a0f1c] border border-slate-800 rounded">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Department</span>
                <span className="text-sm font-semibold text-slate-200 mt-1 block">{employee.jobDetails.department}</span>
              </div>

              <div className="p-3 bg-[#0a0f1c] border border-slate-800 rounded">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Designation</span>
                <span className="text-sm font-semibold text-slate-200 mt-1 block">{employee.jobDetails.designation}</span>
              </div>

              <div className="p-3 bg-[#0a0f1c] border border-slate-800 rounded">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Employment Type</span>
                <span className="text-sm font-semibold text-slate-200 mt-1 block">{employee.jobDetails.employmentType}</span>
              </div>

              <div className="p-3 bg-[#0a0f1c] border border-slate-800 rounded">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Reporting Manager</span>
                <span className="text-sm font-semibold text-slate-200 mt-1 block">{employee.jobDetails.reportingManager}</span>
              </div>

              <div className="p-3 bg-[#0a0f1c] border border-slate-800 rounded">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Date of Joining</span>
                <span className="text-sm font-semibold text-slate-200 mt-1 block">{employee.jobDetails.joiningDate}</span>
              </div>

              <div className="p-3 bg-[#0a0f1c] border border-slate-800 rounded">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Work Location</span>
                <span className="text-sm font-semibold text-slate-200 mt-1 block">{employee.jobDetails.workLocation || 'Bengaluru HQ'}</span>
              </div>

              <div className="p-3 bg-[#0a0f1c] border border-slate-800 rounded md:col-span-3">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Assigned Work Shift</span>
                <span className="text-sm font-semibold text-slate-200 mt-1 block">{employee.jobDetails.shift || 'General Shift (09:00 - 18:00 IST)'}</span>
              </div>
            </div>

            {/* Management & Administration Hierarchy */}
            <div className="mt-4 p-4 bg-[#0a0f1c] border border-purple-900/50 rounded-lg space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-purple-400" />
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                    Supervisory Management & HR Authority
                  </h4>
                </div>
                <span className="text-[10px] font-mono text-purple-300 bg-purple-950/80 px-2 py-0.5 rounded border border-purple-800">
                  Governance Hierarchy
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {/* Managing HR specialist */}
                <div className="p-3 bg-[#0d1322] border border-slate-800 rounded flex flex-col justify-between gap-1">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                    Managing Human Resources Personnel
                  </span>
                  <div className="mt-1">
                    <span className="text-sm font-bold text-purple-300 block">
                      {employee.managedBy?.name || 'HR Operations Manager (Sneha Patel)'}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {employee.managedBy?.email || 'hr@company.com'}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1">
                    Responsible for leave approvals, attendance auditing & profile reviews.
                  </span>
                </div>

                {/* Provisioned by / Administrator */}
                <div className="p-3 bg-[#0d1322] border border-slate-800 rounded flex flex-col justify-between gap-1">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                    Onboarded & Authorized By
                  </span>
                  <div className="mt-1">
                    <span className="text-sm font-bold text-slate-200 block">
                      {employee.createdBy?.name || 'System Executive Administrator'}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {employee.createdBy?.email || 'admin@dayflow.internal'}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1">
                    Direct executive administrator supervising company HR workflows.
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SALARY INFORMATION TAB (READ-ONLY FOR EMPLOYEE) */}
        {activeTab === 'salary' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  Salary & Remuneration (Read-Only – INR)
                </h3>
                <p className="text-[11px] text-slate-400">Employees cannot modify compensation details. Maintained by HR / Finance.</p>
              </div>
              <span className="px-2 py-0.5 text-[10px] bg-slate-800 border border-slate-700 text-slate-400 rounded">
                Currency: INR (₹)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-[#0a0f1c] border border-slate-800 rounded space-y-3">
                <h4 className="text-xs font-semibold text-purple-300 border-b border-slate-800 pb-1">Earnings Component</h4>
                <div className="flex justify-between text-slate-300">
                  <span>Basic Annual Salary</span>
                  <span className="font-mono text-slate-100 font-semibold">{formatINR(employee.salaryDetails.basicSalary)}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>House Rent Allowance (HRA)</span>
                  <span className="font-mono text-slate-100 font-semibold">{formatINR(employee.salaryDetails.hra)}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Special & Flex Allowances</span>
                  <span className="font-mono text-slate-100 font-semibold">{formatINR(employee.salaryDetails.allowances)}</span>
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-slate-100">
                  <span>Annual Gross CTC</span>
                  <span className="font-mono text-purple-400">{formatINR(employee.salaryDetails.grossSalary)}</span>
                </div>
              </div>

              <div className="p-4 bg-[#0a0f1c] border border-slate-800 rounded space-y-3">
                <h4 className="text-xs font-semibold text-amber-300 border-b border-slate-800 pb-1">Deductions & Net Pay</h4>
                <div className="flex justify-between text-slate-300">
                  <span>Statutory TDS & EPF Deductions</span>
                  <span className="font-mono text-slate-100 font-semibold">{formatINR(employee.salaryDetails.deductions)}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Bank Account Number</span>
                  <span className="font-mono text-slate-300">{employee.salaryDetails.bankAccountNumber || '•••• •••• •••• 1000'}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Disbursement Mode</span>
                  <span className="text-slate-300">{employee.salaryDetails.paymentMethod || 'Direct Bank Transfer (NEFT/RTGS)'}</span>
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-slate-100">
                  <span>Annual Net Disbursed</span>
                  <span className="font-mono text-emerald-400">{formatINR(employee.salaryDetails.netSalary)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DOCUMENTS TAB */}
        {activeTab === 'documents' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Uploaded HR Documents</h3>
                <p className="text-[11px] text-slate-400">Verified identification, contracts, certifications, and agreements.</p>
              </div>
            </div>

            {/* Document Upload Form */}
            <form onSubmit={handleAddDocument} className="p-3.5 bg-[#0a0f1c] border border-slate-800 rounded flex flex-col sm:flex-row items-center gap-3">
              <div className="w-full sm:w-1/2">
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Document Name / Title</label>
                <input
                  type="text"
                  required
                  value={newDocName}
                  onChange={e => setNewDocName(e.target.value)}
                  placeholder="e.g. Identity_Proof_PAN_Aadhaar.pdf"
                  className="w-full bg-[#111827] border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="w-full sm:w-1/3">
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Document Category</label>
                <select
                  value={newDocType}
                  onChange={e => setNewDocType(e.target.value)}
                  className="w-full bg-[#111827] border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
                >
                  <option value="Certification">Certification</option>
                  <option value="ID Proof">ID Proof</option>
                  <option value="Resume">Resume / CV</option>
                  <option value="Other">Other Document</option>
                </select>
              </div>

              <div className="w-full sm:w-auto pt-3 sm:pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium rounded border border-purple-500 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {saving ? 'Uploading...' : 'Upload Doc'}
                </button>
              </div>
            </form>

            {/* Document list */}
            <div className="divide-y divide-slate-800 border border-slate-800 rounded overflow-hidden">
              {employee.documents?.length === 0 ? (
                <p className="p-4 text-center text-slate-500 text-xs">No documents uploaded yet.</p>
              ) : (
                employee.documents?.map(doc => (
                  <div key={doc.id} className="p-3 flex items-center justify-between hover:bg-slate-800/30 text-xs">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-800/80 border border-slate-700 rounded text-purple-400">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-semibold text-slate-200 block">{doc.name}</span>
                        <span className="text-[10px] text-slate-400">
                          {doc.type} &bull; Uploaded {doc.uploadDate} &bull; {doc.size}
                        </span>
                      </div>
                    </div>

                    <span className="text-[11px] text-emerald-400 font-medium px-2 py-0.5 bg-emerald-950/60 border border-emerald-800/60 rounded">
                      Verified Vault File
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Email Verification OTP Modal */}
      <EmailVerificationModal
        isOpen={isVerifModalOpen}
        onClose={() => setIsVerifModalOpen(false)}
        targetEmail={employee.personalDetails.email}
      />
    </div>
  );
};
