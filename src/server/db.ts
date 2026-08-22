import fs from 'fs';
import path from 'path';
import {
  User,
  UserRole,
  Employee,
  AttendanceRecord,
  LeaveRequest,
  PayrollRecord,
  AppNotification,
  AuditLog,
  UserCredentialRecord,
  EmailVerificationRecord,
  TokenRequest,
  TokenStatus,
  WorkAssignment,
} from '../types.ts';

interface DatabaseSchema {
  users: User[];
  employees: Employee[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  payroll: PayrollRecord[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  tokens?: TokenRequest[];
  projects?: WorkAssignment[];
  userCredentials?: UserCredentialRecord[];
  emailVerifications?: EmailVerificationRecord[];
}

const DB_FILE_PATH = path.join(process.cwd(), 'data', 'hrms_db.json');

// Ensure data directory exists
function ensureDataDir() {
  const dir = path.dirname(DB_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Initial production database schema with single master Admin account (no demo accounts)
function getInitialData(): DatabaseSchema {
  const users: User[] = [
    {
      id: 'usr_admin_master',
      employeeId: 'EMP-0001',
      name: 'Administrator',
      email: 'admin@dayflow.com',
      role: 'ADMIN',
      password: 'Admin@Dayflow2026',
      emailVerified: true,
      active: true,
      createdAt: '2025-01-01T00:00:00.000Z',
    },
  ];

  const employees: Employee[] = [
    {
      id: 'emp_0001',
      userId: 'usr_admin_master',
      employeeId: 'EMP-0001',
      profilePicture: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      active: true,
      personalDetails: {
        fullName: 'Administrator',
        email: 'admin@dayflow.com',
        phone: '+91 98765 43210',
        address: 'Dayflow Corporate HQ, Bengaluru, Karnataka, India',
        dateOfBirth: '1988-01-01',
        gender: 'Other',
        emergencyContact: 'HQ Security Operations (+91 98765 00000)',
      },
      jobDetails: {
        department: 'Administration & Executive Leadership',
        designation: 'System Administrator',
        joiningDate: '2025-01-01',
        employmentType: 'Full-time',
        reportingManager: 'Board of Directors',
        workLocation: 'Bengaluru HQ Campus',
        shift: 'General (09:00 - 18:00)',
      },
      salaryDetails: {
        basicSalary: 1200000,
        hra: 480000,
        allowances: 240000,
        deductions: 180000,
        grossSalary: 1920000,
        netSalary: 1740000,
        currency: 'INR',
        paymentMethod: 'Direct Deposit',
        bankAccountNumber: '•••• •••• •••• 9012',
      },
      documents: [
        { id: 'doc_admin_1', name: 'Executive_Master_Charter.pdf', type: 'Appointment Letter', uploadDate: '2025-01-01', size: '1.2 MB' },
        { id: 'doc_admin_2', name: 'Enterprise_Security_Clearance.pdf', type: 'Security Clearance', uploadDate: '2025-01-01', size: '2.4 MB' },
      ],
      leaveBalance: { paid: 30, sick: 15, unpaidUsed: 0 },
      managedBy: {
        name: 'Board of Directors',
        email: 'board@dayflow.com',
        role: 'ADMIN',
        designation: 'Executive Leadership Committee',
      },
      createdBy: {
        name: 'System Root',
        email: 'system@dayflow.com',
        role: 'ADMIN',
        date: '2025-01-01',
      },
    },
  ];

  const attendance: AttendanceRecord[] = [];
  const leaves: LeaveRequest[] = [];
  const payroll: PayrollRecord[] = [];

  const notifications: AppNotification[] = [
    {
      id: 'notif_welcome_admin',
      userId: 'usr_admin_master',
      title: 'Workspace Initialized',
      message: 'Dayflow HRMS initialized successfully. Logged in as System Administrator. You can onboard HR team members and manage organization personnel.',
      type: 'system',
      read: false,
      createdAt: new Date().toISOString(),
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'log_init',
      action: 'SYSTEM_INITIALIZED',
      performedBy: 'System',
      targetId: 'EMP-0001',
      timestamp: new Date().toISOString(),
      details: 'Dayflow HRMS production workspace initialized with master Administrator account.',
    },
  ];

  return {
    users,
    employees,
    attendance,
    leaves,
    payroll,
    notifications,
    auditLogs,
    tokens: [],
    projects: [],
  };
}

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    ensureDataDir();
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as DatabaseSchema;

        // Clean out legacy demo accounts
        const demoEmails = [
          'alex@dayflow.com',
          'hr@dayflow.com',
          'jessica.hr@dayflow.com',
          'priya@dayflow.com',
          'marcus@dayflow.com',
          'elena@dayflow.com',
        ];
        const demoEmpIds = ['EMP-1001', 'EMP-1002', 'EMP-1003', 'EMP-1004', 'EMP-1005', 'EMP-1006', 'EMP-1000'];

        parsed.users = (parsed.users || []).filter(
          u => !demoEmails.includes(u.email.toLowerCase()) && !demoEmpIds.includes(u.employeeId)
        );
        parsed.employees = (parsed.employees || []).filter(
          e => !demoEmails.includes(e.personalDetails.email.toLowerCase()) && !demoEmpIds.includes(e.employeeId)
        );
        parsed.attendance = (parsed.attendance || []).filter(a => !demoEmpIds.includes(a.employeeId));
        parsed.leaves = (parsed.leaves || []).filter(l => !demoEmpIds.includes(l.employeeId));
        parsed.payroll = (parsed.payroll || []).filter(p => !demoEmpIds.includes(p.employeeId));

        // Ensure master admin account exists
        let adminUser = parsed.users.find(u => u.email.toLowerCase() === 'admin@dayflow.com');
        if (!adminUser) {
          const init = getInitialData();
          adminUser = init.users[0];
          parsed.users.unshift(adminUser);
        } else {
          adminUser.password = 'Admin@Dayflow2026';
          adminUser.role = 'ADMIN';
          adminUser.name = 'Administrator';
          adminUser.employeeId = adminUser.employeeId || 'EMP-0001';
        }

        let adminEmp = parsed.employees.find(e => e.personalDetails.email.toLowerCase() === 'admin@dayflow.com');
        if (!adminEmp) {
          const init = getInitialData();
          adminEmp = init.employees[0];
          parsed.employees.unshift(adminEmp);
        } else {
          if (adminEmp.salaryDetails) {
            adminEmp.salaryDetails.currency = 'INR';
          }
        }

        // Auto-normalize any custom created records to INR
        if (parsed.employees && Array.isArray(parsed.employees)) {
          parsed.employees.forEach(emp => {
            if (emp.salaryDetails) {
              emp.salaryDetails.currency = 'INR';
            }
          });
        }

        // Ensure userCredentials, emailVerifications, tokens, and projects are arrays
        parsed.userCredentials = parsed.userCredentials || [];
        parsed.emailVerifications = parsed.emailVerifications || [];
        parsed.tokens = parsed.tokens || [];
        parsed.projects = parsed.projects || [];

        // Ensure user credentials exist for all users
        parsed.users.forEach(u => {
          const exists = parsed.userCredentials!.some(c => c.email.toLowerCase() === u.email.toLowerCase());
          if (!exists) {
            parsed.userCredentials!.push({
              id: `cred_${u.id}`,
              userId: u.id,
              employeeId: u.employeeId,
              name: u.name,
              email: u.email.toLowerCase(),
              role: u.role,
              status: u.active ? 'Active' : 'Suspended',
              isEmailVerified: !!u.emailVerified,
              createdAt: u.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          }
        });

        this.saveDirect(parsed);
        return parsed;
      }
    } catch (e) {
      console.error('Failed to load database file, creating fresh initial data:', e);
    }
    const initial = getInitialData();
    this.saveDirect(initial);
    return initial;
  }

  private saveDirect(data: DatabaseSchema) {
    ensureDataDir();
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  }

  public save() {
    this.saveDirect(this.data);
  }

  // Users & Auth
  public findUserByEmail(email: string): User | undefined {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  public findUserById(id: string): User | undefined {
    return this.data.users.find(u => u.id === id);
  }

  public findUserByEmployeeId(empId: string): User | undefined {
    return this.data.users.find(u => u.employeeId === empId);
  }

  public createUser(user: User): User {
    this.data.users.push(user);
    this.save();
    return user;
  }

  public updateUser(idOrEmpId: string, updates: Partial<User>): User | null {
    const idx = this.data.users.findIndex(u => u.id === idOrEmpId || u.employeeId === idOrEmpId || u.email.toLowerCase() === idOrEmpId.toLowerCase());
    if (idx === -1) return null;
    const current = this.data.users[idx];
    const updated: User = {
      ...current,
      ...updates,
    };
    this.data.users[idx] = updated;
    this.save();
    return updated;
  }

  // Employees
  public getEmployees(): Employee[] {
    return this.data.employees;
  }

  public findEmployeeById(idOrEmpId: string): Employee | undefined {
    return this.data.employees.find(e => e.id === idOrEmpId || e.employeeId === idOrEmpId || e.userId === idOrEmpId);
  }

  public createEmployee(emp: Employee): Employee {
    this.data.employees.push(emp);
    this.save();
    return emp;
  }

  public updateEmployee(idOrEmpId: string, updates: Partial<Employee>): Employee | null {
    const idx = this.data.employees.findIndex(e => e.id === idOrEmpId || e.employeeId === idOrEmpId);
    if (idx === -1) return null;

    const current = this.data.employees[idx];
    const updated: Employee = {
      ...current,
      ...updates,
      personalDetails: { ...current.personalDetails, ...(updates.personalDetails || {}) },
      jobDetails: { ...current.jobDetails, ...(updates.jobDetails || {}) },
      salaryDetails: { ...current.salaryDetails, ...(updates.salaryDetails || {}) },
    };

    if (updates.personalDetails?.fullName) {
      const user = this.data.users.find(u => u.employeeId === current.employeeId);
      if (user) {
        user.name = updates.personalDetails.fullName;
      }
    }

    this.data.employees[idx] = updated;
    this.save();
    return updated;
  }

  public deactivateEmployee(idOrEmpId: string, active: boolean = false): boolean {
    const emp = this.findEmployeeById(idOrEmpId);
    if (!emp) return false;
    emp.active = active;
    const usr = this.findUserByEmployeeId(emp.employeeId);
    if (usr) usr.active = active;
    this.save();
    return true;
  }

  // Attendance
  public getAttendance(filter?: { employeeId?: string; date?: string; department?: string; month?: string }): AttendanceRecord[] {
    let list = this.data.attendance;
    if (filter?.employeeId) {
      list = list.filter(a => a.employeeId === filter.employeeId);
    }
    if (filter?.date) {
      list = list.filter(a => a.date === filter.date);
    }
    if (filter?.month) {
      list = list.filter(a => a.date.startsWith(filter.month!));
    }
    if (filter?.department && filter.department !== 'All') {
      list = list.filter(a => a.department === filter.department);
    }
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }

  public getTodayAttendance(employeeId: string, dateStr: string): AttendanceRecord | undefined {
    return this.data.attendance.find(a => a.employeeId === employeeId && a.date === dateStr);
  }

  public checkIn(employeeId: string, dateStr: string, timeStr: string): { success: boolean; message: string; record?: AttendanceRecord } {
    const existing = this.getTodayAttendance(employeeId, dateStr);
    if (existing && existing.checkIn) {
      return { success: false, message: 'You have already checked in today.' };
    }

    const emp = this.findEmployeeById(employeeId);
    if (!emp) return { success: false, message: 'Employee record not found.' };

    const record: AttendanceRecord = existing || {
      id: `att_${employeeId}_${dateStr}`,
      employeeId,
      employeeName: emp.personalDetails.fullName,
      department: emp.jobDetails.department,
      date: dateStr,
      checkIn: timeStr,
      checkOut: null,
      workHours: 0,
      status: 'Present',
    };

    record.checkIn = timeStr;
    record.status = 'Present';

    if (!existing) {
      this.data.attendance.push(record);
    } else {
      const idx = this.data.attendance.findIndex(a => a.id === record.id);
      this.data.attendance[idx] = record;
    }

    this.addAuditLog('CHECK_IN', emp.personalDetails.fullName, employeeId, `Checked in at ${timeStr}`);
    this.save();
    return { success: true, message: 'Checked in successfully.', record };
  }

  public checkOut(employeeId: string, dateStr: string, timeStr: string): { success: boolean; message: string; record?: AttendanceRecord } {
    const record = this.getTodayAttendance(employeeId, dateStr);
    if (!record || !record.checkIn) {
      return { success: false, message: 'Cannot check out without checking in first.' };
    }
    if (record.checkOut) {
      return { success: false, message: 'You have already checked out today.' };
    }

    const inParts = record.checkIn.split(':').map(Number);
    const outParts = timeStr.split(':').map(Number);
    const inTotalMins = inParts[0] * 60 + inParts[1];
    const outTotalMins = outParts[0] * 60 + outParts[1];
    const diffHours = Math.max(0, (outTotalMins - inTotalMins) / 60);

    record.checkOut = timeStr;
    record.workHours = Number(diffHours.toFixed(2));
    if (diffHours < 4.5) {
      record.status = 'Half Day';
    } else {
      record.status = 'Present';
    }

    const idx = this.data.attendance.findIndex(a => a.id === record.id);
    this.data.attendance[idx] = record;

    this.addAuditLog('CHECK_OUT', record.employeeName, employeeId, `Checked out at ${timeStr} (${record.workHours} hrs)`);
    this.save();
    return { success: true, message: 'Checked out successfully.', record };
  }

  public updateAttendanceRecord(id: string, updates: Partial<AttendanceRecord>, modifiedBy: string): AttendanceRecord | null {
    const idx = this.data.attendance.findIndex(a => a.id === id);
    if (idx === -1) return null;

    const existing = this.data.attendance[idx];
    const updated: AttendanceRecord = {
      ...existing,
      ...updates,
      modifiedBy,
      updatedAt: new Date().toISOString(),
    };

    if (updated.checkIn && updated.checkOut) {
      const inParts = updated.checkIn.split(':').map(Number);
      const outParts = updated.checkOut.split(':').map(Number);
      const inTotalMins = inParts[0] * 60 + inParts[1];
      const outTotalMins = outParts[0] * 60 + outParts[1];
      const diffHours = Math.max(0, (outTotalMins - inTotalMins) / 60);
      updated.workHours = Number(diffHours.toFixed(2));
    }

    this.data.attendance[idx] = updated;
    this.addAuditLog('ATTENDANCE_CORRECTED', modifiedBy, updated.employeeId, `Modified attendance for ${updated.date}: ${updated.status}`);
    this.save();
    return updated;
  }

  // Leaves
  public getLeaves(filter?: { employeeId?: string; status?: string; role?: UserRole }): LeaveRequest[] {
    let list = this.data.leaves;
    if (filter?.employeeId) {
      list = list.filter(l => l.employeeId === filter.employeeId);
    }
    if (filter?.status && filter.status !== 'All') {
      list = list.filter(l => l.status === filter.status);
    }
    if (filter?.role) {
      list = list.filter(l => {
        const u = this.findUserByEmployeeId(l.employeeId);
        const r = l.employeeRole || u?.role || 'EMPLOYEE';
        return r === filter.role;
      });
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public applyLeave(leave: Omit<LeaveRequest, 'id' | 'createdAt' | 'status'>): LeaveRequest {
    const id = `leave_${Date.now()}`;
    const applicantUser = this.findUserByEmployeeId(leave.employeeId);
    const applicantRole = leave.employeeRole || applicantUser?.role || 'EMPLOYEE';
    const emp = this.findEmployeeById(leave.employeeId);

    // Calculate daily wage rate and financial deduction impact based on monthly CTC (30 days/month standard)
    const monthlyGross = emp ? emp.salaryDetails.grossSalary / 12 : 75000;
    const dailyRate = Math.round(monthlyGross / 30);
    const cutPercentage = Number(((leave.days / 30) * 100).toFixed(2));
    const cutAmount = Math.round(leave.days * dailyRate);

    const isHalfDay = leave.isHalfDay ?? (leave.days === 0.5);

    const newLeave: LeaveRequest = {
      ...leave,
      id,
      days: leave.days,
      isHalfDay,
      halfDaySession: leave.halfDaySession,
      dailyRate: leave.dailyRate || dailyRate,
      salaryCutPercentage: leave.salaryCutPercentage ?? cutPercentage,
      salaryCutAmount: leave.salaryCutAmount ?? cutAmount,
      employeeRole: applicantRole,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    this.data.leaves.unshift(newLeave);

    // Dynamic notification routing by role:
    // HR applicant -> Notify ADMIN users (Admins approve HR leaves)
    // EMPLOYEE applicant -> Notify HR users (HR approves Employee leaves)
    const dayLabel = isHalfDay ? `0.5 Day (Half Day)` : `${leave.days} day(s)`;
    if (applicantRole === 'HR') {
      const adminUsers = this.data.users.filter(u => u.role === 'ADMIN');
      for (const u of adminUsers) {
        this.createNotification({
          userId: u.id,
          employeeId: leave.employeeId,
          leaveId: id,
          title: 'HR Staff Leave Request',
          message: `HR Staff ${leave.employeeName} (${leave.employeeId}) requested ${dayLabel} ${leave.leaveType} (${leave.startDate} to ${leave.endDate}). Est. Impact: ${cutPercentage}% (₹${cutAmount.toLocaleString('en-IN')}). Requires Admin approval.`,
          type: 'leave',
          actionData: {
            leaveId: id,
            employeeId: leave.employeeId,
            employeeName: leave.employeeName,
            days: leave.days,
            startDate: leave.startDate,
            endDate: leave.endDate,
            leaveType: leave.leaveType,
            salaryCutPercentage: cutPercentage,
            salaryCutAmount: cutAmount,
            status: 'Pending',
          },
        });
      }
    } else {
      const hrUsers = this.data.users.filter(u => u.role === 'HR');
      for (const u of hrUsers) {
        this.createNotification({
          userId: u.id,
          employeeId: leave.employeeId,
          leaveId: id,
          title: 'Employee Leave Application',
          message: `Employee ${leave.employeeName} (${leave.employeeId}) applied for ${dayLabel} ${leave.leaveType} (${leave.startDate} to ${leave.endDate}). Est. Impact: ${cutPercentage}% (₹${cutAmount.toLocaleString('en-IN')}). Requires HR review.`,
          type: 'leave',
          actionData: {
            leaveId: id,
            employeeId: leave.employeeId,
            employeeName: leave.employeeName,
            days: leave.days,
            startDate: leave.startDate,
            endDate: leave.endDate,
            leaveType: leave.leaveType,
            salaryCutPercentage: cutPercentage,
            salaryCutAmount: cutAmount,
            status: 'Pending',
          },
        });
      }
    }

    this.save();
    return newLeave;
  }

  public cancelLeave(leaveId: string, employeeId: string): boolean {
    const leave = this.data.leaves.find(l => l.id === leaveId && l.employeeId === employeeId);
    if (!leave || leave.status !== 'Pending') return false;
    leave.status = 'Cancelled';
    this.save();
    return true;
  }

  public approveLeave(
    leaveId: string,
    adminName: string,
    options?:
      | {
          comment?: string;
          approvedDays?: number;
          approvedStartDate?: string;
          approvedEndDate?: string;
          isHalfDay?: boolean;
          halfDaySession?: 'First Half (Morning)' | 'Second Half (Afternoon)';
        }
      | string
  ): LeaveRequest | null {
    const leave = this.data.leaves.find(l => l.id === leaveId);
    if (!leave) return null;

    const opts = typeof options === 'string' ? { comment: options } : options || {};
    const adminComment = opts.comment || 'Approved by HR/Admin';

    if (leave.requestedDays === undefined) {
      leave.requestedDays = leave.days;
    }

    const requestedDays = leave.requestedDays || leave.days;
    const finalDays =
      opts.approvedDays !== undefined && !isNaN(Number(opts.approvedDays)) && Number(opts.approvedDays) > 0
        ? Number(opts.approvedDays)
        : leave.days;

    const approvedStartDate = opts.approvedStartDate || leave.startDate;
    const approvedEndDate = opts.approvedEndDate || leave.endDate;
    const isHalfDay =
      opts.isHalfDay !== undefined
        ? opts.isHalfDay
        : finalDays === 0.5 || String(finalDays).endsWith('.5');
    const halfDaySession = opts.halfDaySession || leave.halfDaySession;

    const isPartial =
      finalDays < requestedDays || approvedStartDate !== leave.startDate || approvedEndDate !== leave.endDate;
    const approvalType: 'Full' | 'Partial' = isPartial ? 'Partial' : 'Full';

    const emp = this.findEmployeeById(leave.employeeId);
    const monthlyGross = emp ? emp.salaryDetails.grossSalary / 12 : 75000;
    const dailyRate = leave.dailyRate || Math.round(monthlyGross / 30);
    const cutPercentage = Number(((finalDays / 30) * 100).toFixed(2));
    const cutAmount = Math.round(finalDays * dailyRate);

    leave.status = 'Approved';
    leave.approvedBy = adminName;
    leave.adminComment = adminComment;
    leave.approvedDays = finalDays;
    leave.days = finalDays;
    leave.approvedStartDate = approvedStartDate;
    leave.approvedEndDate = approvedEndDate;
    leave.approvalType = approvalType;
    leave.isHalfDay = isHalfDay;
    if (halfDaySession) leave.halfDaySession = halfDaySession;
    leave.salaryCutPercentage = cutPercentage;
    leave.salaryCutAmount = cutAmount;
    leave.updatedAt = new Date().toISOString();

    // 1. Deduct leave balance on employee
    if (emp && emp.leaveBalance) {
      if (leave.leaveType === 'Paid Leave') {
        emp.leaveBalance.paid = Math.max(0, emp.leaveBalance.paid - finalDays);
      } else if (leave.leaveType === 'Sick Leave') {
        emp.leaveBalance.sick = Math.max(0, emp.leaveBalance.sick - finalDays);
      } else {
        emp.leaveBalance.unpaidUsed += finalDays;
      }
    }

    // 2. Automatically update/create attendance records for approved dates
    const start = new Date(approvedStartDate);
    const end = new Date(approvedEndDate);

    for (let cur = new Date(start); cur <= end; cur.setDate(cur.getDate() + 1)) {
      const dayOfWeek = cur.getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) continue;

      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, '0');
      const d = String(cur.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${d}`;

      const attStatus = isHalfDay ? 'Half Day' : 'Leave';
      const attHours = isHalfDay ? 4.0 : 0;
      const attNotes = isHalfDay
        ? `Approved ${approvalType} Half-Day ${leave.leaveType} (${finalDays}d, ${halfDaySession || '0.5d'})`
        : `Approved ${approvalType} ${leave.leaveType} (${finalDays}d)`;

      const existingAtt = this.getTodayAttendance(leave.employeeId, dateStr);
      if (existingAtt) {
        existingAtt.status = attStatus;
        existingAtt.workHours = attHours;
        existingAtt.notes = attNotes;
        existingAtt.modifiedBy = adminName;
      } else if (emp) {
        this.data.attendance.push({
          id: `att_${leave.employeeId}_${dateStr}`,
          employeeId: leave.employeeId,
          employeeName: emp.personalDetails.fullName,
          department: emp.jobDetails.department,
          date: dateStr,
          checkIn: isHalfDay ? '09:00:00' : null,
          checkOut: isHalfDay ? '13:00:00' : null,
          workHours: attHours,
          status: attStatus,
          notes: attNotes,
          modifiedBy: adminName,
        });
      }
    }

    // 3. Notify Employee with salary deduction & duration details
    const empUser = this.findUserByEmployeeId(leave.employeeId);
    if (empUser) {
      const typeLabel = isPartial
        ? `Partially Approved for ${finalDays} day(s) (out of ${requestedDays} days requested)`
        : `Approved for ${finalDays} day(s)`;
      const dateLabel = approvedStartDate === approvedEndDate ? approvedStartDate : `${approvedStartDate} to ${approvedEndDate}`;
      const cutNote =
        cutAmount > 0
          ? ` Salary Deduction: ${cutPercentage}% (₹${cutAmount.toLocaleString('en-IN')}).`
          : '';

      this.createNotification({
        userId: empUser.id,
        employeeId: leave.employeeId,
        leaveId: leave.id,
        title: isPartial ? 'Leave Request Partially Approved' : 'Leave Request Approved',
        message: `Your ${leave.leaveType} was ${typeLabel} (${dateLabel}) by ${adminName}.${cutNote} Remarks: ${adminComment}`,
        type: 'leave',
        actionData: {
          leaveId: leave.id,
          employeeId: leave.employeeId,
          employeeName: leave.employeeName,
          days: finalDays,
          startDate: approvedStartDate,
          endDate: approvedEndDate,
          leaveType: leave.leaveType,
          salaryCutPercentage: cutPercentage,
          salaryCutAmount: cutAmount,
          status: 'Approved',
        },
      });
    }

    this.addAuditLog(
      isPartial ? 'LEAVE_PARTIALLY_APPROVED' : 'LEAVE_APPROVED',
      adminName,
      leave.employeeId,
      `Approved ${isPartial ? 'partial ' : ''}leave (${finalDays}d, ${approvedStartDate} - ${approvedEndDate}) for ${leave.employeeName}: ${adminComment}`
    );
    this.save();
    return leave;
  }

  public rejectLeave(leaveId: string, adminName: string, reason: string): LeaveRequest | null {
    const leave = this.data.leaves.find(l => l.id === leaveId);
    if (!leave) return null;

    leave.status = 'Rejected';
    leave.approvedBy = adminName;
    leave.adminComment = reason || 'Request rejected';
    leave.updatedAt = new Date().toISOString();

    const empUser = this.findUserByEmployeeId(leave.employeeId);
    if (empUser) {
      this.createNotification({
        userId: empUser.id,
        employeeId: leave.employeeId,
        leaveId: leave.id,
        title: 'Leave Request Rejected',
        message: `Your ${leave.leaveType} for ${leave.startDate} to ${leave.endDate} was declined by ${adminName}. Remarks: ${leave.adminComment}`,
        type: 'leave',
        actionData: {
          leaveId: leave.id,
          employeeId: leave.employeeId,
          employeeName: leave.employeeName,
          days: leave.days,
          startDate: leave.startDate,
          endDate: leave.endDate,
          leaveType: leave.leaveType,
          status: 'Rejected',
        },
      });
    }

    this.addAuditLog('LEAVE_REJECTED', adminName, leave.employeeId, `Rejected leave for ${leave.employeeName}: ${reason}`);
    this.save();
    return leave;
  }

  // Payroll
  public getPayroll(filter?: { employeeId?: string; payPeriod?: string }): PayrollRecord[] {
    let list = this.data.payroll;
    if (filter?.employeeId) {
      list = list.filter(p => p.employeeId === filter.employeeId);
    }
    if (filter?.payPeriod && filter.payPeriod !== 'All') {
      list = list.filter(p => p.payPeriod === filter.payPeriod);
    }
    return list.sort((a, b) => b.payPeriod.localeCompare(a.payPeriod));
  }

  public updateSalaryDetails(employeeId: string, details: Partial<Employee['salaryDetails']>, adminName: string): Employee | null {
    const emp = this.findEmployeeById(employeeId);
    if (!emp) return null;

    const basic = details.basicSalary !== undefined ? details.basicSalary : emp.salaryDetails.basicSalary;
    const hra = details.hra !== undefined ? details.hra : emp.salaryDetails.hra;
    const allowances = details.allowances !== undefined ? details.allowances : emp.salaryDetails.allowances;
    const deductions = details.deductions !== undefined ? details.deductions : emp.salaryDetails.deductions;
    const gross = basic + hra + allowances;
    const net = Math.max(0, gross - deductions);

    emp.salaryDetails = {
      ...emp.salaryDetails,
      ...details,
      basicSalary: basic,
      hra,
      allowances,
      deductions,
      grossSalary: gross,
      netSalary: net,
    };

    const currentPeriod = new Date().toISOString().substring(0, 7);
    const existingPay = this.data.payroll.find(p => p.employeeId === employeeId && p.payPeriod === currentPeriod);
    if (existingPay) {
      existingPay.basicSalary = basic;
      existingPay.hra = hra;
      existingPay.allowances = allowances;
      existingPay.deductions = deductions;
      existingPay.grossSalary = gross;
      existingPay.netSalary = net;
      existingPay.updatedBy = adminName;
    } else {
      this.data.payroll.unshift({
        id: `pay_${currentPeriod.replace('-', '_')}_${employeeId.replace('EMP-', '')}`,
        employeeId,
        employeeName: emp.personalDetails.fullName,
        department: emp.jobDetails.department,
        designation: emp.jobDetails.designation,
        payPeriod: currentPeriod,
        basicSalary: basic,
        hra,
        allowances,
        deductions,
        grossSalary: gross,
        netSalary: net,
        status: 'Processed',
        updatedBy: adminName,
        createdAt: new Date().toISOString(),
      });
    }

    const empUser = this.findUserByEmployeeId(employeeId);
    if (empUser) {
      this.createNotification({
        userId: empUser.id,
        employeeId,
        title: 'Salary Information Updated',
        message: `Your compensation structure has been revised by ${adminName}. Net monthly: ₹${(net / 12).toFixed(2)}.`,
        type: 'payroll',
      });
    }

    this.addAuditLog('SALARY_UPDATED', adminName, employeeId, `Updated salary structure: Net = ₹${net}`);
    this.save();
    return emp;
  }

  // Notifications
  public getNotifications(userId: string): AppNotification[] {
    return this.data.notifications
      .filter(n => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public createNotification(notif: Omit<AppNotification, 'id' | 'createdAt' | 'read'>): AppNotification {
    const newNotif: AppNotification = {
      ...notif,
      id: `notif_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.data.notifications.unshift(newNotif);
    this.save();
    return newNotif;
  }

  public markNotificationAsRead(id: string, userId: string): boolean {
    const notif = this.data.notifications.find(n => n.id === id && n.userId === userId);
    if (!notif) return false;
    notif.read = true;
    this.save();
    return true;
  }

  public markAllNotificationsAsRead(userId: string): boolean {
    this.data.notifications
      .filter(n => n.userId === userId)
      .forEach(n => (n.read = true));
    this.save();
    return true;
  }

  // Audit Logs
  public addAuditLog(action: string, performedBy: string, targetId: string | undefined, details: string) {
    this.data.auditLogs.unshift({
      id: `log_${Date.now()}_${Math.floor(Math.random() * 100)}`,
      action,
      performedBy,
      targetId,
      timestamp: new Date().toISOString(),
      details,
    });
  }

  public getAuditLogs(): AuditLog[] {
    return this.data.auditLogs.slice(0, 50);
  }

  // ----------------------------------------------------
  // TOKEN REQUESTS & COMPANY CLAIMS (REPAIRS, LOANS, EXPENSES)
  // ----------------------------------------------------
  public getTokens(filter?: { employeeId?: string; status?: string; category?: string }): TokenRequest[] {
    let list = this.data.tokens || [];
    if (filter?.employeeId) {
      list = list.filter(t => t.employeeId === filter.employeeId);
    }
    if (filter?.status && filter.status !== 'All') {
      list = list.filter(t => t.status === filter.status);
    }
    if (filter?.category && filter.category !== 'All') {
      list = list.filter(t => t.category === filter.category);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public createToken(token: Omit<TokenRequest, 'id' | 'createdAt' | 'status'>): TokenRequest {
    const id = `tok_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newToken: TokenRequest = {
      ...token,
      id,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    if (!this.data.tokens) this.data.tokens = [];
    this.data.tokens.unshift(newToken);

    // Notify HR / Admins about new token request
    const hrUsers = this.data.users.filter(u => u.role === 'HR' || u.role === 'ADMIN');
    const amountStr = token.amount ? ` (Claim: ₹${token.amount.toLocaleString('en-IN')})` : '';
    for (const u of hrUsers) {
      this.createNotification({
        userId: u.id,
        employeeId: token.employeeId,
        title: `New Token: ${token.category}`,
        message: `${token.employeeName} (${token.employeeId}) raised a token: "${token.title}"${amountStr}. Priority: ${token.priority}.`,
        type: 'token',
      });
    }

    this.addAuditLog(
      'TOKEN_RAISED',
      token.employeeName,
      token.employeeId,
      `Raised ${token.category} token: ${token.title}${amountStr}`
    );

    this.save();
    return newToken;
  }

  public updateTokenStatus(
    id: string,
    status: TokenStatus,
    adminComment: string,
    approvedBy: string
  ): TokenRequest | null {
    if (!this.data.tokens) this.data.tokens = [];
    const token = this.data.tokens.find(t => t.id === id);
    if (!token) return null;

    token.status = status;
    token.adminComment = adminComment || (status === 'Approved' ? 'Approved by HR/Admin' : 'Updated by HR/Admin');
    token.approvedBy = approvedBy;
    token.updatedAt = new Date().toISOString();

    // Notify applicant employee
    const empUser = this.findUserByEmployeeId(token.employeeId);
    if (empUser) {
      const amountStr = token.amount ? ` for ₹${token.amount.toLocaleString('en-IN')}` : '';
      this.createNotification({
        userId: empUser.id,
        employeeId: token.employeeId,
        title: `Token Request ${status}`,
        message: `Your token "${token.title}" (${token.category}${amountStr}) was marked as ${status} by ${approvedBy}. Remarks: ${token.adminComment}`,
        type: 'token',
      });
    }

    this.addAuditLog(
      `TOKEN_${status.toUpperCase()}`,
      approvedBy,
      token.employeeId,
      `Token "${token.title}" marked as ${status}: ${adminComment}`
    );

    this.save();
    return token;
  }

  // ----------------------------------------------------
  // PROJECT WORK ASSIGNMENT & TIMELINE / DEADLINE MANAGEMENT
  // ----------------------------------------------------
  public getProjects(filter?: { employeeId?: string; managerId?: string; status?: string }): WorkAssignment[] {
    let list = this.data.projects || [];
    if (filter?.employeeId) {
      list = list.filter(p => p.assignedTo.some(a => a.employeeId === filter.employeeId) || p.assignedBy.employeeId === filter.employeeId);
    }
    if (filter?.managerId) {
      list = list.filter(p => p.assignedBy.employeeId === filter.managerId);
    }
    if (filter?.status && filter.status !== 'All') {
      list = list.filter(p => p.status === filter.status);
    }
    return list.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  }

  public findProjectById(id: string): WorkAssignment | undefined {
    return (this.data.projects || []).find(p => p.id === id);
  }

  public createProject(
    project: Omit<WorkAssignment, 'id' | 'createdAt'> & { id?: string }
  ): WorkAssignment {
    const id = project.id || `proj_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newProject: WorkAssignment = {
      ...project,
      id,
      status: project.status || 'To Do',
      progress: project.progress !== undefined ? project.progress : 0,
      createdAt: new Date().toISOString(),
    };
    if (!this.data.projects) this.data.projects = [];
    this.data.projects.unshift(newProject);

    // Notify each assigned employee
    for (const member of newProject.assignedTo) {
      const empUser = this.findUserByEmployeeId(member.employeeId);
      if (empUser) {
        this.createNotification({
          userId: empUser.id,
          employeeId: member.employeeId,
          title: `New Project Work Assigned: ${newProject.projectName}`,
          message: `Manager ${newProject.assignedBy.name} assigned you to "${newProject.title}". Deadline: ${newProject.deadline} (Priority: ${newProject.priority}). Check your Calendar for timeline dates.`,
          type: 'project',
        });
      }
    }

    this.addAuditLog(
      'PROJECT_ASSIGNED',
      newProject.assignedBy.name,
      newProject.id,
      `Assigned project "${newProject.projectName}: ${newProject.title}" to ${newProject.assignedTo.map(a => a.employeeName).join(', ')} (Deadline: ${newProject.deadline})`
    );

    this.save();
    return newProject;
  }

  public updateProject(
    id: string,
    updates: Partial<WorkAssignment>,
    modifierName: string
  ): WorkAssignment | null {
    if (!this.data.projects) this.data.projects = [];
    const idx = this.data.projects.findIndex(p => p.id === id);
    if (idx === -1) return null;

    const existing = this.data.projects[idx];
    const updated: WorkAssignment = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.data.projects[idx] = updated;

    this.addAuditLog(
      'PROJECT_UPDATED',
      modifierName,
      id,
      `Updated work assignment "${updated.title}" — Status: ${updated.status}, Progress: ${updated.progress}%`
    );

    this.save();
    return updated;
  }

  public deleteProject(id: string, deleterName: string): boolean {
    if (!this.data.projects) return false;
    const initialLen = this.data.projects.length;
    this.data.projects = this.data.projects.filter(p => p.id !== id);
    if (this.data.projects.length !== initialLen) {
      this.addAuditLog('PROJECT_DELETED', deleterName, id, `Deleted project task assignment ${id}`);
      this.save();
      return true;
    }
    return false;
  }

  // ----------------------------------------------------
  // DATABASE 1: USER CREDENTIALS METHODS
  // ----------------------------------------------------
  public getUserCredentials(): UserCredentialRecord[] {
    if (!this.data.userCredentials) {
      this.data.userCredentials = this.data.users.map(u => ({
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role,
        employeeId: u.employeeId,
        passwordHash: u.password ? '••••••••' : undefined,
        status: u.active ? (u.emailVerified ? 'Active' : 'Pending_Verification') : 'Suspended',
        isEmailVerified: !!u.emailVerified,
        createdAt: u.createdAt,
        updatedAt: u.createdAt,
      }));
      this.save();
    }
    return this.data.userCredentials;
  }

  public syncUserCredential(user: User): UserCredentialRecord {
    if (!this.data.userCredentials) {
      this.data.userCredentials = [];
    }
    const idx = this.data.userCredentials.findIndex(c => c.id === user.id || c.email.toLowerCase() === user.email.toLowerCase());
    const cred: UserCredentialRecord = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      employeeId: user.employeeId,
      passwordHash: user.password ? '••••••••' : undefined,
      status: user.active ? (user.emailVerified ? 'Active' : 'Pending_Verification') : 'Suspended',
      isEmailVerified: !!user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: new Date().toISOString(),
    };

    if (idx >= 0) {
      this.data.userCredentials[idx] = cred;
    } else {
      this.data.userCredentials.push(cred);
    }
    this.save();
    return cred;
  }

  // ----------------------------------------------------
  // DATABASE 2: EMAIL VERIFICATIONS & OTP METHODS
  // ----------------------------------------------------
  public getEmailVerifications(): EmailVerificationRecord[] {
    if (!this.data.emailVerifications) {
      this.data.emailVerifications = [];
    }
    return this.data.emailVerifications.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public createEmailVerification(
    email: string,
    userId?: string,
    employeeId?: string,
    purpose: EmailVerificationRecord['purpose'] = 'Account_Activation'
  ): EmailVerificationRecord {
    if (!this.data.emailVerifications) {
      this.data.emailVerifications = [];
    }

    const cleanEmail = email.trim().toLowerCase();

    // Invalidate any older pending OTPs for this email
    this.data.emailVerifications.forEach(v => {
      if (v.email.toLowerCase() === cleanEmail && v.status === 'Pending') {
        v.status = 'Expired';
      }
    });

    // Generate random secure 6-digit OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 minutes expiry

    const newRecord: EmailVerificationRecord = {
      id: `verif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      email: cleanEmail,
      userId,
      employeeId,
      otpCode,
      verificationToken: `vtok_${Math.random().toString(36).substring(2)}_${Date.now()}`,
      status: 'Pending',
      expiresAt,
      attempts: 0,
      maxAttempts: 5,
      dispatchedAt: new Date().toISOString(),
      purpose,
      metadata: {
        deliveryChannel: 'Email_SMTP',
      },
      createdAt: new Date().toISOString(),
    };

    this.data.emailVerifications.unshift(newRecord);
    this.addAuditLog(
      'EMAIL_VERIFICATION_DISPATCHED',
      userId || 'System',
      employeeId || cleanEmail,
      `Verification OTP dispatched to ${cleanEmail} (Purpose: ${purpose})`
    );
    this.save();
    return newRecord;
  }

  public verifyEmailOtp(
    email: string,
    otpCode: string
  ): { success: boolean; message: string; record?: EmailVerificationRecord } {
    if (!this.data.emailVerifications) {
      this.data.emailVerifications = [];
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otpCode.trim();

    const pending = this.data.emailVerifications.find(
      v => v.email.toLowerCase() === cleanEmail && v.status === 'Pending'
    );

    if (!pending) {
      return {
        success: false,
        message: 'No active verification request found for this email address. Please request a new code.',
      };
    }

    // Expiry check
    if (new Date(pending.expiresAt).getTime() < Date.now()) {
      pending.status = 'Expired';
      this.save();
      return {
        success: false,
        message: 'Verification code has expired. Please request a fresh OTP code.',
      };
    }

    // Attempts check
    if (pending.attempts >= pending.maxAttempts) {
      pending.status = 'Revoked';
      this.save();
      return {
        success: false,
        message: 'Maximum verification attempts exceeded. Code has been revoked.',
      };
    }

    if (pending.otpCode !== cleanOtp) {
      pending.attempts += 1;
      if (pending.attempts >= pending.maxAttempts) {
        pending.status = 'Revoked';
      }
      this.save();
      return {
        success: false,
        message: `Invalid code. ${pending.maxAttempts - pending.attempts} attempts remaining.`,
      };
    }

    // Success!
    pending.status = 'Verified';
    pending.verifiedAt = new Date().toISOString();

    // Update user & credentials
    const user = this.findUserByEmail(cleanEmail);
    if (user) {
      user.emailVerified = true;
      this.updateUser(user.id, { emailVerified: true });
      this.syncUserCredential(user);
    }

    this.addAuditLog(
      'EMAIL_VERIFIED',
      user?.name || cleanEmail,
      user?.employeeId || cleanEmail,
      `Email ${cleanEmail} verified successfully via OTP token.`
    );

    this.save();
    return {
      success: true,
      message: 'Email address verified successfully!',
      record: pending,
    };
  }
}

export const db = new Database();
