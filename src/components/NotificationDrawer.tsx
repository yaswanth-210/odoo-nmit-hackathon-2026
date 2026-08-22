import React, { useState } from 'react';
import {
  X,
  Check,
  Bell,
  Calendar,
  DollarSign,
  Clock,
  User,
  Shield,
  CheckCircle2,
  XCircle,
  Sliders,
  ExternalLink,
  ChevronRight,
  Info,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import { LeaveRequest, AppNotification } from '../types.ts';
import { LeaveApprovalModal } from './LeaveApprovalModal.tsx';
import { formatINR } from '../utils/formatters.ts';

interface NotificationDrawerProps {
  isOpen?: boolean;
  onClose?: () => void;
  onNavigate?: (tab: string, empId?: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
  onNavigate,
}) => {
  const {
    notifications,
    unreadCount,
    isOpen: contextIsOpen,
    setIsOpen,
    markAsRead,
    markAllAsRead,
    refreshNotifications,
  } = useNotifications();
  const { user } = useAuth();
  const isHRorAdmin = user?.role === 'ADMIN' || user?.role === 'HR';

  const drawerOpen = propIsOpen !== undefined ? propIsOpen : contextIsOpen;
  const handleClose = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (typeof propOnClose === 'function') {
      propOnClose();
    }
    if (typeof setIsOpen === 'function') {
      setIsOpen(false);
    }
  };

  const [filter, setFilter] = useState<'all' | 'unread' | 'leave' | 'payroll' | 'attendance'>('all');
  const [activeModalLeave, setActiveModalLeave] = useState<LeaveRequest | null>(null);
  const [modalMode, setModalMode] = useState<'Full' | 'Partial' | 'Reject'>('Full');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [quickProcessingId, setQuickProcessingId] = useState<string | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  if (!drawerOpen) return null;

  const filtered = notifications.filter(n => {
    if (filter === 'unread') return !n.read;
    if (filter === 'leave') return n.type === 'leave';
    if (filter === 'payroll') return n.type === 'payroll';
    if (filter === 'attendance') return n.type === 'attendance';
    return true;
  });

  const getIcon = (type: string) => {
    switch (type) {
      case 'leave':
        return <Calendar className="w-3.5 h-3.5 text-purple-400" />;
      case 'payroll':
        return <DollarSign className="w-3.5 h-3.5 text-emerald-400" />;
      case 'attendance':
        return <Clock className="w-3.5 h-3.5 text-blue-400" />;
      case 'profile':
        return <User className="w-3.5 h-3.5 text-amber-400" />;
      default:
        return <Shield className="w-3.5 h-3.5 text-subtle" />;
    }
  };

  const formatTimestamp = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  // Open leave modal from notification
  const handleOpenLeaveModal = async (
    notif: AppNotification,
    mode: 'Full' | 'Partial' | 'Reject' = 'Full'
  ) => {
    markAsRead(notif.id);
    const leaveId = notif.leaveId || notif.actionData?.leaveId;

    if (leaveId) {
      try {
        const allLeaves = await api.getAllLeaves();
        const found = allLeaves.find(l => l.id === leaveId);
        if (found) {
          setActiveModalLeave(found);
          setModalMode(mode);
          setIsModalOpen(true);
          return;
        }
      } catch (e) {
        console.error('Error fetching leave for modal:', e);
      }
    }

    // Fallback if full leave object not fetched: create minimal object from actionData
    if (notif.actionData) {
      const fallbackLeave: LeaveRequest = {
        id: notif.actionData.leaveId || notif.leaveId || `leave_${Date.now()}`,
        employeeId: notif.actionData.employeeId || notif.employeeId || 'EMP-UNKNOWN',
        employeeName: notif.actionData.employeeName || 'Employee',
        department: 'Operations',
        leaveType: (notif.actionData.leaveType as any) || 'Paid Leave',
        startDate: notif.actionData.startDate || new Date().toISOString().substring(0, 10),
        endDate: notif.actionData.endDate || new Date().toISOString().substring(0, 10),
        days: notif.actionData.days || 1,
        requestedDays: notif.actionData.days || 1,
        reason: notif.message,
        status: (notif.actionData.status as any) || 'Pending',
        salaryCutPercentage: notif.actionData.salaryCutPercentage || 3.33,
        salaryCutAmount: notif.actionData.salaryCutAmount || 2500,
        createdAt: notif.createdAt,
      };
      setActiveModalLeave(fallbackLeave);
      setModalMode(mode);
      setIsModalOpen(true);
      return;
    }

    // If no action data, navigate directly to leaves view
    if (onNavigate) {
      if (isHRorAdmin) {
        onNavigate('leaves');
      } else {
        onNavigate('leave');
      }
      handleClose();
    }
  };

  // Quick 1-click approve from notification
  const handleQuickApprove = async (notif: AppNotification, e: React.MouseEvent) => {
    e.stopPropagation();
    const leaveId = notif.leaveId || notif.actionData?.leaveId;
    if (!leaveId) {
      handleOpenLeaveModal(notif, 'Full');
      return;
    }

    setQuickProcessingId(notif.id);
    try {
      await api.approveLeave(leaveId, 'Approved via Quick Action in Notification Panel');
      await markAsRead(notif.id);
      await refreshNotifications();
      setActionSuccessMsg('Leave approved in full.');
      setTimeout(() => setActionSuccessMsg(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Approval failed');
    } finally {
      setQuickProcessingId(null);
    }
  };

  // Handle general notification click
  const handleNotificationClick = (notif: AppNotification) => {
    if (!notif.read) {
      markAsRead(notif.id);
    }

    if (notif.type === 'leave') {
      if (isHRorAdmin && (notif.title.includes('Request') || notif.title.includes('Application') || notif.leaveId)) {
        handleOpenLeaveModal(notif, 'Full');
      } else if (onNavigate) {
        if (isHRorAdmin) {
          onNavigate('leaves');
        } else {
          onNavigate('leave');
        }
        handleClose();
      }
    } else if (notif.type === 'payroll' && onNavigate) {
      onNavigate('payroll');
      handleClose();
    } else if (notif.type === 'attendance' && onNavigate) {
      onNavigate('attendance');
      handleClose();
    } else if (notif.type === 'profile' && onNavigate) {
      onNavigate(isHRorAdmin ? 'employees' : 'profile');
      handleClose();
    }
  };

  return (
    <>
      <div
        id="notification-drawer-backdrop"
        className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={handleClose}
      >
        <div
          id="notification-drawer"
          className="w-full max-w-md h-full bg-[#0d1322] border-l border-divider shadow-2xl flex flex-col text-primary"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-divider bg-[#111827]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-purple-950/80 border border-purple-800 flex items-center justify-center text-purple-400">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-secondary">Notifications & Approvals</h3>
                <span className="text-[10px] text-subtle">Real-time alerts & action hub</span>
              </div>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono font-medium bg-purple-950/80 border border-purple-800 text-purple-300 rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  id="btn-mark-all-read"
                  type="button"
                  onClick={() => markAllAsRead()}
                  className="text-[11px] text-purple-400 hover:text-purple-300 hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
              )}
              <button
                id="btn-close-notifs"
                type="button"
                onClick={handleClose}
                className="p-1 text-subtle hover:text-primary-strong rounded hover:bg-surface-raised cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {actionSuccessMsg && (
            <div className="mx-3 mt-2.5 p-2 bg-emerald-950/80 border border-emerald-800 rounded text-emerald-300 text-xs flex items-center justify-between animate-in fade-in duration-150">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                {actionSuccessMsg}
              </span>
              <button type="button" onClick={() => setActionSuccessMsg(null)} className="text-emerald-400 hover:text-primary-strong">
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Filter chips */}
          <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-300/80 dark:border-divider/80 overflow-x-auto bg-surface">
            {(['all', 'unread', 'leave', 'payroll', 'attendance'] as const).map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-0.5 text-[11px] font-medium rounded transition capitalize whitespace-nowrap cursor-pointer ${
                  filter === tab
                    ? 'bg-purple-950/80 text-purple-300 border border-purple-800/80'
                    : 'text-subtle hover:text-secondary hover:bg-surface-raised/60'
                }`}
              >
                {tab === 'leave' ? 'Leaves & Approvals' : tab}
              </button>
            ))}
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60 p-2.5 space-y-1.5">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-center px-4">
                <Bell className="w-8 h-8 text-slate-600 mb-2" />
                <p className="text-xs text-subtle font-medium">No notifications</p>
                <p className="text-[11px] text-slate-500 mt-1">You are all caught up!</p>
              </div>
            ) : (
              filtered.map(notif => {
                const isLeaveActionable =
                  isHRorAdmin &&
                  notif.type === 'leave' &&
                  (notif.title.includes('Request') || notif.title.includes('Application') || !!notif.leaveId);

                return (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-3 rounded-lg transition cursor-pointer flex flex-col gap-2 border ${
                      notif.read
                        ? 'bg-[#0f172a]/40 border-transparent hover:bg-surface-raised/30'
                        : 'bg-[#151d30] border-divider-strong/70 hover:bg-[#1a233a]'
                    }`}
                  >
                    <div className="flex gap-2.5 items-start">
                      <div className="p-1.5 rounded bg-surface-raised/80 border border-divider-strong/50 mt-0.5 shrink-0">
                        {getIcon(notif.type)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4
                            className={`text-xs font-semibold truncate ${
                              notif.read ? 'text-muted' : 'text-primary'
                            }`}
                          >
                            {notif.title}
                          </h4>
                          {!notif.read && (
                            <span className="w-2 h-2 rounded-full bg-purple-400 shrink-0 animate-pulse" />
                          )}
                        </div>

                        <p className="text-[11px] text-subtle mt-0.5 leading-relaxed">
                          {notif.message}
                        </p>

                        <div className="flex items-center justify-between mt-2 pt-1 text-[10px] text-slate-500 border-t border-divider/40">
                          <span className="font-mono">{formatTimestamp(notif.createdAt)}</span>
                          <div className="flex items-center gap-2">
                            {!notif.read && (
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  markAsRead(notif.id);
                                }}
                                className="text-subtle hover:text-purple-400 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3 h-3" /> Mark read
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Hub for HR/Admin Leave Requests directly inside the notification! */}
                    {isLeaveActionable && (
                      <div
                        className="mt-1 p-2 bg-[#090d18] border border-purple-900/60 rounded-md flex flex-col gap-1.5"
                        onClick={e => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-between text-[10px] text-purple-300 font-medium">
                          <span className="flex items-center gap-1">
                            <Sliders className="w-3 h-3 text-purple-400" />
                            Leave Approval Action
                          </span>
                          {notif.actionData?.days && (
                            <span className="font-mono text-subtle">
                              {notif.actionData.days} Day(s) requested
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => handleOpenLeaveModal(notif, 'Partial')}
                            className="px-2 py-1 bg-purple-950/80 hover:bg-purple-900 border border-purple-700/80 text-purple-200 rounded text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition"
                            title="Choose exact days (e.g. 2 or 2.5d) and dates to approve"
                          >
                            <Sliders className="w-2.5 h-2.5" />
                            Partial / Custom
                          </button>

                          <button
                            type="button"
                            disabled={quickProcessingId === notif.id}
                            onClick={e => handleQuickApprove(notif, e)}
                            className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 border border-emerald-500 text-primary-strong rounded text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition shadow-xs"
                            title="Approve all days as requested"
                          >
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            Full Approve
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenLeaveModal(notif, 'Reject')}
                            className="px-2 py-1 bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 rounded text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition"
                            title="Reject leave request"
                          >
                            <XCircle className="w-2.5 h-2.5" />
                            Reject
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Embedded Leave Approval Modal */}
      {isModalOpen && activeModalLeave && (
        <LeaveApprovalModal
          isOpen={isModalOpen}
          leave={activeModalLeave}
          initialMode={modalMode}
          onClose={() => {
            setIsModalOpen(false);
            setActiveModalLeave(null);
          }}
          onSuccess={(updated, msg) => {
            refreshNotifications();
            setActionSuccessMsg(msg);
            setTimeout(() => setActionSuccessMsg(null), 4500);
          }}
        />
      )}
    </>
  );
};
