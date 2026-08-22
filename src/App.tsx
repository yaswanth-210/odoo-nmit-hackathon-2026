import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { NotificationProvider, useNotifications } from './context/NotificationContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { NotificationDrawer } from './components/NotificationDrawer.tsx';
import { AuditLogsModal } from './views/AuditLogsModal.tsx';
import { DatabaseManagementModal } from './components/DatabaseManagementModal.tsx';
import { EmailVerificationModal } from './components/EmailVerificationModal.tsx';
import { syncAllToFirestore } from './services/firebase.ts';

// Views
import { LoginView } from './views/LoginView.tsx';
import { RegisterView } from './views/RegisterView.tsx';
import { EmployeeDashboard } from './views/EmployeeDashboard.tsx';
import { EmployeeProfile } from './views/EmployeeProfile.tsx';
import { EmployeeAttendance } from './views/EmployeeAttendance.tsx';
import { EmployeeLeave } from './views/EmployeeLeave.tsx';
import { EmployeePayroll } from './views/EmployeePayroll.tsx';

// Admin / HR Views
import { AdminDashboard } from './views/AdminDashboard.tsx';
import { AdminEmployees } from './views/AdminEmployees.tsx';
import { AdminAttendance } from './views/AdminAttendance.tsx';
import { AdminLeaves } from './views/AdminLeaves.tsx';
import { AdminPayroll } from './views/AdminPayroll.tsx';
import { AdminReports } from './views/AdminReports.tsx';

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const { isDrawerOpen, setIsDrawerOpen } = useNotifications();
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [prefilledEmail, setPrefilledEmail] = useState('');
  const [loginSuccessMsg, setLoginSuccessMsg] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedEmpId, setSelectedEmpId] = useState<string | undefined>(undefined);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [isDatabaseModalOpen, setIsDatabaseModalOpen] = useState(false);
  const [isEmailVerifModalOpen, setIsEmailVerifModalOpen] = useState(false);

  // Auto-seed Firestore on initial app boot so collections appear immediately in Firebase console
  useEffect(() => {
    syncAllToFirestore().catch(e => console.warn('Background Firestore sync note:', e));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0c] flex flex-col items-center justify-center text-slate-400 text-xs gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
        <span className="font-mono text-slate-300">Initializing Dayflow HRMS...</span>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    if (authView === 'register') {
      return (
        <RegisterView
          onSwitchToLogin={(email?: string, successMessage?: string) => {
            if (email) setPrefilledEmail(email);
            if (successMessage) setLoginSuccessMsg(successMessage);
            setAuthView('login');
          }}
        />
      );
    }
    return (
      <LoginView
        initialEmail={prefilledEmail}
        initialSuccessMessage={loginSuccessMsg}
        onSwitchToRegister={() => {
          setLoginSuccessMsg('');
          setAuthView('register');
        }}
      />
    );
  }

  const isHRorAdmin = user.role === 'ADMIN' || user.role === 'HR';

  const handleNavigate = (tab: string, empId?: string) => {
    setActiveTab(tab);
    if (empId) {
      setSelectedEmpId(empId);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-slate-100 flex flex-col selection:bg-purple-900 selection:text-purple-200">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        onTabChange={handleNavigate}
        onOpenAuditLogs={() => setIsAuditModalOpen(true)}
        onOpenDatabaseModal={() => setIsDatabaseModalOpen(true)}
        onOpenEmailVerification={() => setIsEmailVerifModalOpen(true)}
      />

      {/* Main Viewport Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {/* EMPLOYEE WORKSPACE */}
        {!isHRorAdmin && (
          <>
            {activeTab === 'dashboard' && <EmployeeDashboard onNavigate={handleNavigate} />}
            {activeTab === 'profile' && <EmployeeProfile />}
            {activeTab === 'attendance' && <EmployeeAttendance />}
            {activeTab === 'leave' && <EmployeeLeave />}
            {activeTab === 'payroll' && <EmployeePayroll />}
          </>
        )}

        {/* HR / ADMIN WORKSPACE */}
        {isHRorAdmin && (
          <>
            {activeTab === 'dashboard' && <AdminDashboard onNavigate={handleNavigate} />}
            {activeTab === 'employees' && (
              <AdminEmployees
                selectedEmpId={selectedEmpId}
                onClearSelected={() => setSelectedEmpId(undefined)}
              />
            )}
            {activeTab === 'attendance' && <AdminAttendance />}
            {activeTab === 'leaves' && <AdminLeaves />}
            {activeTab === 'payroll' && <AdminPayroll />}
            {activeTab === 'reports' && <AdminReports />}
          </>
        )}
      </main>

      {/* Notification Drawer */}
      <NotificationDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onNavigate={handleNavigate}
      />

      {/* Audit Logs Modal for Admins */}
      <AuditLogsModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
      />

      {/* Firebase Dual-Database Console Modal */}
      <DatabaseManagementModal
        isOpen={isDatabaseModalOpen}
        onClose={() => setIsDatabaseModalOpen(false)}
      />

      {/* Email Verification OTP Modal */}
      <EmailVerificationModal
        isOpen={isEmailVerifModalOpen}
        onClose={() => setIsEmailVerifModalOpen(false)}
      />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-4 px-6 text-center text-[11px] text-slate-500 bg-[#0a0f1c]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Dayflow HRMS &bull; Enterprise Human Resource Management</span>
          <span className="font-mono text-slate-400">
            Instance: FY 2026 &bull; Logged in as: <strong className="text-purple-300">{user.name} ({user.role})</strong>
          </span>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <AppContent />
      </NotificationProvider>
    </AuthProvider>
  );
}
