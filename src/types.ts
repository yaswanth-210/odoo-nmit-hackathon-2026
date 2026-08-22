export type UserRole = 'EMPLOYEE' | 'MANAGER' | 'HR' | 'ADMIN';

export type AttendanceStatus = 'Present' | 'Absent' | 'Half Day' | 'Leave';
export type LeaveType = 'Paid Leave' | 'Sick Leave' | 'Unpaid Leave';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Internship';

export type ProjectPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type ProjectStatus = 'To Do' | 'In Progress' | 'Under Review' | 'Completed';

export interface WorkAssignment {
  id: string;
  title: string;
  projectName: string;
  description: string;
  assignedBy: {
    userId: string;
    employeeId: string;
    name: string;
    role: UserRole;
  };
  assignedTo: {
    employeeId: string;
    employeeName: string;
    department?: string;
  }[];
  startDate: string; // YYYY-MM-DD
  deadline: string;  // YYYY-MM-DD
  priority: ProjectPriority;
  status: ProjectStatus;
  progress: number;  // 0 - 100%
  color?: string;    // Theme color for calendar & timeline
  createdAt: string;
  updatedAt?: string;
}

export interface User {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: UserRole;
  password?: string;
  emailVerified: boolean;
  active: boolean;
  createdAt: string;
}

export interface PersonalDetails {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  dateOfBirth: string;
  gender?: string;
  emergencyContact?: string;
}

export interface JobDetails {
  department: string;
  designation: string;
  joiningDate: string;
  employmentType: EmploymentType;
  reportingManager: string;
  workLocation?: string;
  shift?: string;
}

export interface SalaryDetails {
  basicSalary: number;
  hra: number;
  allowances: number;
  deductions: number;
  grossSalary: number;
  netSalary: number;
  currency: string;
  paymentMethod?: string;
  bankAccountNumber?: string;
}

export interface EmployeeDocument {
  id: string;
  name: string;
  type: string;
  uploadDate: string;
  size: string;
  url?: string;
}

export interface Employee {
  id: string;
  userId: string;
  employeeId: string;
  personalDetails: PersonalDetails;
  jobDetails: JobDetails;
  salaryDetails: SalaryDetails;
  documents: EmployeeDocument[];
  profilePicture?: string;
  active: boolean;
  leaveBalance?: {
    paid: number;
    sick: number;
    unpaidUsed: number;
  };
  managedBy?: {
    name: string;
    email: string;
    role: UserRole;
    designation?: string;
    phone?: string;
  };
  createdBy?: {
    name: string;
    email: string;
    role: UserRole;
    date?: string;
  };
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string; // YYYY-MM-DD
  checkIn: string | null; // HH:mm:ss or HH:mm
  checkOut: string | null;
  workHours: number; // in hours (decimal or calculated)
  status: AttendanceStatus;
  modifiedBy?: string;
  notes?: string;
  updatedAt?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeRole?: UserRole;
  department: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  requestedDays?: number;
  approvedDays?: number;
  approvedStartDate?: string;
  approvedEndDate?: string;
  approvalType?: 'Full' | 'Partial' | 'Rejected';
  reason: string;
  status: LeaveStatus;
  isHalfDay?: boolean;
  halfDaySession?: 'First Half (Morning)' | 'Second Half (Afternoon)';
  salaryCutPercentage?: number;
  salaryCutAmount?: number;
  dailyRate?: number;
  adminComment?: string;
  approvedBy?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  payPeriod: string; // e.g. "2026-08"
  basicSalary: number;
  hra: number;
  allowances: number;
  deductions: number;
  grossSalary: number;
  netSalary: number;
  leaveDeductions?: number;
  expectedNetSalary?: number;
  approvedLeaveDays?: number;
  status: 'Processed' | 'Paid' | 'Pending';
  paymentDate?: string;
  updatedBy: string;
  createdAt: string;
}

export type TokenCategory =
  | 'Hardware / Laptop Repair'
  | 'Salary Advance / Loan'
  | 'Expense / Reimbursement'
  | 'Workplace / Facilities'
  | 'IT / Technical Support'
  | 'Other';

export type TokenPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TokenStatus = 'Pending' | 'Approved' | 'Rejected' | 'Resolved';

export interface TokenRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  category: TokenCategory;
  title: string;
  description: string;
  amount?: number;
  priority: TokenPriority;
  status: TokenStatus;
  attachment?: string;
  adminComment?: string;
  approvedBy?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  employeeId?: string;
  title: string;
  message: string;
  type: 'leave' | 'attendance' | 'payroll' | 'profile' | 'token' | 'project' | 'system';
  read: boolean;
  leaveId?: string;
  actionData?: {
    leaveId?: string;
    employeeId?: string;
    employeeName?: string;
    days?: number;
    startDate?: string;
    endDate?: string;
    leaveType?: string;
    salaryCutPercentage?: number;
    salaryCutAmount?: number;
    status?: string;
  };
  createdAt: string;
}

export interface AuditLog {
  id: string;
  action: string;
  performedBy: string;
  targetId?: string;
  timestamp: string;
  details: string;
}

export interface UserCredentialRecord {
  id: string;
  userId?: string;
  email: string;
  name: string;
  role: UserRole;
  employeeId: string;
  passwordHash?: string;
  status: 'Active' | 'Pending_Verification' | 'Suspended';
  isEmailVerified: boolean;
  lastLoginAt?: string;
  failedAttempts?: number;
  securitySalt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailVerificationRecord {
  id: string;
  email: string;
  userId?: string;
  employeeId?: string;
  otpCode: string;
  verificationToken?: string;
  status: 'Pending' | 'Verified' | 'Expired' | 'Revoked';
  expiresAt: string;
  attempts: number;
  maxAttempts: number;
  dispatchedAt: string;
  verifiedAt?: string;
  purpose: 'Account_Activation' | 'Email_Change' | 'Password_Reset' | 'Two_Factor_Auth';
  metadata?: {
    ipAddress?: string;
    userAgent?: string;
    deliveryChannel?: 'Email_SMTP' | 'Cloud_Relay' | 'Direct_OTP';
  };
  createdAt: string;
}

export interface FirebaseDatabaseStatus {
  connected: boolean;
  projectId: string;
  databaseId: string;
  databases: {
    userCredentials: {
      collection: string;
      description: string;
      recordCount: number;
      status: 'Online' | 'Synchronized' | 'Offline';
      lastSync: string;
    };
    emailVerifications: {
      collection: string;
      description: string;
      recordCount: number;
      pendingCount: number;
      verifiedCount: number;
      status: 'Online' | 'Synchronized' | 'Offline';
      lastSync: string;
    };
  };
}

export interface AuthResponse {
  token: string;
  user: User;
  employee: Employee;
}
