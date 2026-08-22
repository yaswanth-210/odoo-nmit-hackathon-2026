import React, { useState } from 'react';
import {
  Layers,
  LayoutDashboard,
  User as UserIcon,
  CalendarCheck,
  Calendar,
  CreditCard,
  Users,
  FileCheck2,
  BarChart3,
  Bell,
  LogOut,
  ChevronDown,
  Shield,
  UserCheck,
  Menu,
  X,
  History,
  MailCheck,
  Ticket,
  Briefcase,
  Moon,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { UserRole } from '../types.ts';

interface NavbarProps {
  currentTab?: string;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  onSelectTab?: (tab: string) => void;
  onOpenAuditLogs?: () => void;
  onOpenEmailVerification?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  activeTab,
  onTabChange,
  onSelectTab,
  onOpenAuditLogs,
  onOpenEmailVerification,
}) => {
  const selectedTab = currentTab || activeTab || 'dashboard';
  const handleTabClick = (tab: string) => {
    if (onTabChange) onTabChange(tab);
    if (onSelectTab) onSelectTab(tab);
  };
  const { user, employee, logout } = useAuth();
  const { unreadCount, toggleOpen: toggleNotifications } = useNotifications();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const toggleTheme = () => {
    const isNowDark = !isDark;
    if (isNowDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    setIsDark(isNowDark);
  };

  if (!user) return null;

  const isAdminOrHR = user.role === 'ADMIN' || user.role === 'HR';

  const employeeLinks = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Work & Projects', icon: Briefcase },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'leave', label: 'Time Off', icon: Calendar },
    { id: 'tokens', label: 'Raise Token / Claims', icon: Ticket },
    { id: 'payroll', label: 'Payroll', icon: CreditCard },
  ];

  const managerLinks = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Assign & Track Projects', icon: Briefcase },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'leave', label: 'Time Off', icon: Calendar },
    { id: 'tokens', label: 'Raise Token / Claims', icon: Ticket },
    { id: 'payroll', label: 'Payroll', icon: CreditCard },
  ];

  const hrLinks = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Project Work & Deadlines', icon: Briefcase },
    { id: 'employees', label: 'Employees', icon: Users },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'leaves', label: 'Leave Approvals', icon: FileCheck2 },
    { id: 'tokens', label: 'Token Requests & Claims', icon: Ticket },
    { id: 'payroll', label: 'Payroll', icon: CreditCard },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  ];

  const adminLinks = [
    { id: 'dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Project Work & Deadlines', icon: Briefcase },
    { id: 'employees', label: 'HR Team', icon: Users },
    { id: 'attendance', label: 'Attendance Oversight', icon: CalendarCheck },
    { id: 'leaves', label: 'HR Leave Approvals', icon: FileCheck2 },
    { id: 'tokens', label: 'Token Requests & Claims', icon: Ticket },
    { id: 'payroll', label: 'Payroll Oversight', icon: CreditCard },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  ];

  const links =
    user.role === 'ADMIN'
      ? adminLinks
      : user.role === 'HR'
      ? hrLinks
      : user.role === 'MANAGER'
      ? managerLinks
      : employeeLinks;

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'ADMIN':
        return <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-rose-950/80 border border-rose-800 text-rose-300 rounded">ADMIN</span>;
      case 'HR':
        return <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-blue-950/80 border border-blue-800 text-blue-300 rounded">HR</span>;
      case 'MANAGER':
        return <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-purple-950/80 border border-purple-800 text-purple-300 rounded">MANAGER</span>;
      default:
        return <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-950/80 border border-emerald-800 text-emerald-300 rounded">EMP</span>;
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0d1322] border-b border-slate-300/80 dark:border-divider/80 shadow-md backdrop-blur-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Brand & Logo */}
        <div className="flex items-center gap-6">
          <div
            id="brand-logo"
            onClick={() => handleTabClick('dashboard')}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="w-7 h-7 rounded bg-gradient-to-tr from-purple-700 to-indigo-600 flex items-center justify-center text-primary-strong shadow-xs group-hover:opacity-90 transition">
              <Layers className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 leading-none">
                <span className="text-sm font-bold tracking-tight text-primary-strong">DAYFLOW</span>
                {getRoleBadge(user.role)}
              </div>
              <span className="text-[9px] text-subtle tracking-wider uppercase font-mono mt-0.5">HR & Workforce</span>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-1">
            {links.map(link => {
              const Icon = link.icon;
              const active = selectedTab === link.id;
              return (
                <button
                  key={link.id}
                  id={`nav-link-${link.id}`}
                  onClick={() => handleTabClick(link.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition flex items-center gap-1.5 cursor-pointer ${active
                    ? 'bg-purple-950/70 text-purple-200 border border-purple-800/70 shadow-xs'
                    : 'text-subtle hover:text-secondary hover:bg-slate-100/50 dark:bg-surface-raised/50'
                    }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-purple-400' : 'text-slate-500'}`} />
                  {link.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right Section: Notification, Audit, User menu */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Audit Logs button for HR/Admin */}
          {isAdminOrHR && onOpenAuditLogs && (
            <button
              id="btn-audit-logs"
              onClick={onOpenAuditLogs}
              title="System Audit Trail"
              className="p-2 text-subtle hover:text-secondary hover:bg-surface-raised/60 rounded border border-divider transition hidden md:flex items-center gap-1 text-xs cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-[11px] hidden xl:inline">Audit Logs</span>
            </button>
          )}

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 text-subtle hover:text-secondary hover:bg-surface-raised/60 rounded border border-divider transition cursor-pointer"
            title="Toggle Theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notifications Bell */}
          <button
            id="btn-notifications-bell"
            onClick={toggleNotifications}
            className="relative p-2 text-subtle hover:text-secondary hover:bg-surface-raised/60 rounded border border-divider transition cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span
                id="unread-badge-counter"
                className="absolute -top-1 -right-1 w-4 h-4 bg-purple-600 text-primary-strong font-bold text-[9px] rounded-full flex items-center justify-center ring-2 ring-[#0d1322] animate-pulse"
              >
                {unreadCount}
              </span>
            )}
          </button>

          {/* Dedicated Sign Out Button */}
          <button
            id="btn-header-signout"
            onClick={() => logout()}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold text-rose-300 hover:text-rose-100 bg-rose-950/50 hover:bg-rose-900/80 border border-rose-800/80 transition cursor-pointer shadow-xs"
            title="Sign Out to Login Page"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>

          {/* User Profile dropdown */}
          <div className="relative">
            <button
              id="btn-user-menu"
              onClick={() => setUserMenuOpen(prev => !prev)}
              className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded border border-divider bg-[#121829] hover:bg-[#182138] transition cursor-pointer"
            >
              <img
                src={employee?.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                alt={user.name}
                className="w-6 h-6 rounded-full object-cover border border-divider-strong"
              />
              <div className="hidden sm:flex flex-col text-left leading-none">
                <span className="text-xs font-semibold text-secondary truncate max-w-[110px]">{user.name}</span>
                <span className="text-[10px] text-subtle font-mono">{user.employeeId}</span>
              </div>
              <ChevronDown className="w-3 h-3 text-subtle" />
            </button>

            {userMenuOpen && (
              <div
                id="user-menu-dropdown"
                className="absolute right-0 mt-2 w-56 bg-[#101726] border border-divider-strong/80 rounded-md shadow-2xl py-1 z-50 text-xs text-secondary"
                onClick={() => setUserMenuOpen(false)}
              >
                <div className="px-3 py-2 border-b border-divider">
                  <p className="font-semibold text-primary">{user.name}</p>
                  <p className="text-[11px] text-subtle truncate">{user.email}</p>
                  <p className="text-[10px] text-purple-400 font-mono mt-0.5">Role: {user.role}</p>
                </div>

                <button
                  onClick={() => handleTabClick('profile')}
                  className="w-full text-left px-3 py-2 hover:bg-surface-raised/80 flex items-center gap-2 text-muted cursor-pointer"
                >
                  <UserIcon className="w-3.5 h-3.5 text-subtle" />
                  My Profile
                </button>

                {onOpenEmailVerification && (
                  <button
                    onClick={onOpenEmailVerification}
                    className="w-full text-left px-3 py-2 hover:bg-surface-raised/80 flex items-center justify-between text-muted cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <MailCheck className="w-3.5 h-3.5 text-blue-400" />
                      Email Verification
                    </div>
                    {user.emailVerified ? (
                      <span className="text-[9px] font-semibold text-emerald-400 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800">
                        Verified
                      </span>
                    ) : (
                      <span className="text-[9px] font-semibold text-amber-400 bg-amber-950 px-1.5 py-0.5 rounded border border-amber-800">
                        Pending
                      </span>
                    )}
                  </button>
                )}

                <div className="border-t border-divider my-1" />

                <button
                  id="btn-logout"
                  onClick={() => logout()}
                  className="w-full text-left px-3 py-2 hover:bg-rose-950/40 text-rose-400 flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-400" />
                  Sign Out
                </button>
              </div>
            )}
          </div>

          {/* Mobile hamburger toggle */}
          <button
            onClick={() => setMobileMenuOpen(prev => !prev)}
            className="lg:hidden p-1.5 rounded border border-divider text-subtle hover:text-primary-strong"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation collapse */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0d1322] border-b border-divider px-4 py-3 space-y-1">
          {links.map(link => {
            const Icon = link.icon;
            const active = selectedTab === link.id;
            return (
              <button
                key={link.id}
                onClick={() => {
                  handleTabClick(link.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded text-xs font-medium flex items-center gap-2 ${active ? 'bg-purple-950/80 text-purple-300 border border-purple-800/80' : 'text-muted hover:bg-surface-raised'
                  }`}
              >
                <Icon className="w-4 h-4 text-subtle" />
                {link.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
