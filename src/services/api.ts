import {
  AuthResponse,
  User,
  Employee,
  AttendanceRecord,
  LeaveRequest,
  PayrollRecord,
  AppNotification,
  AuditLog,
  UserRole,
  FirebaseDatabaseStatus,
  UserCredentialRecord,
  EmailVerificationRecord,
  TokenRequest,
  WorkAssignment,
} from '../types.ts';

const TOKEN_KEY = 'dayflow_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(endpoint, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data: any = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed with status ${res.status}`);
  }

  return data as T;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  verifyOnboardingEmail: (email: string) =>
    request<{
      success: boolean;
      email: string;
      name: string;
      employeeId: string;
      role: UserRole;
      department: string;
      designation: string;
      hasPasswordSet: boolean;
    }>('/api/auth/verify-onboarding-email', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  setupPassword: (payload: { email: string; password: string; confirmPassword: string }) =>
    request<{ success: boolean; message: string; email: string }>('/api/auth/setup-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload: {
    employeeId: string;
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: UserRole;
  }) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request<{ user: User; employee: Employee }>('/api/auth/me'),

  logout: () =>
    request<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    }),

  // Firebase Dual-Database & Email Verification Endpoints
  getDatabaseStatus: () => request<FirebaseDatabaseStatus>('/api/auth/database-status'),

  sendVerificationOtp: (email: string, purpose?: string) =>
    request<{
      success: boolean;
      message: string;
      verificationId: string;
      email: string;
      expiresAt: string;
      previewOtp?: string;
    }>('/api/auth/send-verification-otp', {
      method: 'POST',
      body: JSON.stringify({ email, purpose }),
    }),

  verifyEmailOtp: (email: string, otpCode: string) =>
    request<{
      success: boolean;
      message: string;
      record: EmailVerificationRecord;
    }>('/api/auth/verify-email-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otpCode }),
    }),

  getUserCredentials: () => request<UserCredentialRecord[]>('/api/auth/user-credentials'),

  getEmailVerifications: () => request<EmailVerificationRecord[]>('/api/auth/email-verifications'),

  // Employees
  getEmployees: () => request<Employee[]>('/api/employees'),
  getEmployee: (id: string) => request<Employee>(`/api/employees/${id}`),
  createEmployee: (payload: Partial<Employee> & { role?: UserRole }) =>
    request<Employee>('/api/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateEmployee: (id: string, payload: Partial<Employee>) =>
    request<Employee>(`/api/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deactivateEmployee: (id: string) =>
    request<{ message: string }>(`/api/employees/${id}`, {
      method: 'DELETE',
    }),

  // Attendance
  checkIn: (date?: string, time?: string) =>
    request<{ success: boolean; message: string; record: AttendanceRecord }>('/api/attendance/check-in', {
      method: 'POST',
      body: JSON.stringify({ date, time }),
    }),
  checkOut: (date?: string, time?: string) =>
    request<{ success: boolean; message: string; record: AttendanceRecord }>('/api/attendance/check-out', {
      method: 'POST',
      body: JSON.stringify({ date, time }),
    }),
  getMyAttendance: (params?: { month?: string; date?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return request<{ records: AttendanceRecord[]; today: AttendanceRecord | null }>(`/api/attendance/my?${query}`);
  },
  getAllAttendance: (params?: { employeeId?: string; date?: string; department?: string; month?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return request<AttendanceRecord[]>(`/api/attendance/all?${query}`);
  },
  updateAttendance: (id: string, updates: Partial<AttendanceRecord>) =>
    request<AttendanceRecord>(`/api/attendance/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  correctAttendance: (id: string, updates: Partial<AttendanceRecord>) =>
    request<AttendanceRecord>(`/api/attendance/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),

  // Leave
  applyLeave: (payload: {
    leaveType: string;
    startDate: string;
    endDate: string;
    days: number;
    reason: string;
    isHalfDay?: boolean;
    halfDaySession?: 'First Half (Morning)' | 'Second Half (Afternoon)';
    salaryCutPercentage?: number;
    salaryCutAmount?: number;
    dailyRate?: number;
  }) =>
    request<LeaveRequest>('/api/leaves', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMyLeaves: () => request<{ leaves: LeaveRequest[]; balance: { paid: number; sick: number; unpaidUsed: number } }>('/api/leaves/my'),
  getAllLeaves: (params?: { status?: string; employeeId?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return request<LeaveRequest[]>(`/api/leaves/all?${query}`);
  },
  approveLeave: (
    id: string,
    payload?:
      | string
      | {
          comment?: string;
          approvedDays?: number;
          approvedStartDate?: string;
          approvedEndDate?: string;
          isHalfDay?: boolean;
          halfDaySession?: 'First Half (Morning)' | 'Second Half (Afternoon)';
        }
  ) => {
    const body = typeof payload === 'string' ? { comment: payload } : payload || {};
    return request<LeaveRequest>(`/api/leaves/${id}/approve`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },
  rejectLeave: (id: string, comment: string) =>
    request<LeaveRequest>(`/api/leaves/${id}/reject`, {
      method: 'PUT',
      body: JSON.stringify({ comment }),
    }),
  cancelLeave: (id: string) =>
    request<{ message: string }>(`/api/leaves/${id}/cancel`, {
      method: 'PUT',
    }),

  // Payroll
  getMyPayroll: () =>
    request<{ currentSalary: Employee['salaryDetails']; records: PayrollRecord[] }>('/api/payroll/my'),
  getAllPayroll: (params?: { payPeriod?: string; employeeId?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return request<{ records: PayrollRecord[]; employees: Array<{ id: string; employeeId: string; name: string; department: string; designation: string; salaryDetails: Employee['salaryDetails'] }> }>(`/api/payroll/all?${query}`);
  },
  updateSalary: (employeeId: string, salaryData: Partial<Employee['salaryDetails']>) =>
    request<Employee['salaryDetails']>(`/api/payroll/${employeeId}`, {
      method: 'PUT',
      body: JSON.stringify(salaryData),
    }),

  // Token Requests & Claims (Hardware repairs, advances, reimbursements, issues)
  getMyTokens: (params?: { status?: string; category?: string }) => {
    const query = new URLSearchParams(params as Record<string, string> || {}).toString();
    return request<TokenRequest[]>(`/api/tokens/my?${query}`);
  },
  getAllTokens: (params?: { employeeId?: string; status?: string; category?: string }) => {
    const query = new URLSearchParams(params as Record<string, string> || {}).toString();
    return request<TokenRequest[]>(`/api/tokens/all?${query}`);
  },
  createToken: (payload: {
    category: string;
    title: string;
    description: string;
    amount?: number;
    priority?: string;
    attachment?: string;
  }) =>
    request<TokenRequest>('/api/tokens', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateTokenStatus: (id: string, payload: { status: string; adminComment?: string }) =>
    request<TokenRequest>(`/api/tokens/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Project Work & Timeline Assignments
  getMyProjects: (params?: { status?: string }) => {
    const query = new URLSearchParams(params as Record<string, string> || {}).toString();
    return request<WorkAssignment[]>(`/api/projects/my?${query}`);
  },
  getAllProjects: (params?: { employeeId?: string; managerId?: string; status?: string }) => {
    const query = new URLSearchParams(params as Record<string, string> || {}).toString();
    return request<WorkAssignment[]>(`/api/projects/all?${query}`);
  },
  createProject: (payload: {
    title: string;
    projectName: string;
    description: string;
    assignedTo: { employeeId: string; employeeName: string; department?: string }[];
    startDate: string;
    deadline: string;
    priority?: string;
    color?: string;
  }) =>
    request<WorkAssignment>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProject: (id: string, payload: Partial<WorkAssignment>) =>
    request<WorkAssignment>(`/api/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteProject: (id: string) =>
    request<{ message: string }>(`/api/projects/${id}`, {
      method: 'DELETE',
    }),

  // Notifications
  getNotifications: () =>
    request<{ notifications: AppNotification[]; unreadCount: number }>('/api/notifications'),
  markNotificationRead: (id: string) =>
    request<{ message: string }>(`/api/notifications/${id}/read`, {
      method: 'PUT',
    }),
  markAllNotificationsRead: () =>
    request<{ message: string }>('/api/notifications/read-all', {
      method: 'PUT',
    }),

  // Analytics & Logs
  getDashboardAnalytics: () =>
    request<{
      summary: {
        totalEmployees: number;
        presentToday: number;
        absentToday: number;
        onLeaveToday: number;
        pendingLeaves: number;
        totalPayrollGross: number;
        totalPayrollNet: number;
        averageSalary: number;
      };
      leaveStats: {
        pending: number;
        approved: number;
        rejected: number;
        byType: Record<string, number>;
      };
      attendanceDistribution: Array<{ name: string; value: number; fill: string }>;
      departmentData: Array<{ name: string; headcount: number; totalSalary: number; avgSalary: number }>;
    }>('/api/analytics/dashboard'),

  getAuditLogs: () => request<AuditLog[]>('/api/audit-logs'),
};
