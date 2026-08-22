import React, { useState, useEffect } from 'react';
import { ShieldCheck, X, Search, Clock, User, AlertCircle, FileText } from 'lucide-react';
import { api } from '../services/api.ts';
import { AuditLog } from '../types.ts';

interface AuditLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuditLogsModal: React.FC<AuditLogsModalProps> = ({ isOpen, onClose }) => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const fetchLogs = async () => {
      setLoading(true);
      try {
        const data = await api.getAuditLogs();
        setLogs(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredLogs = logs.filter(
    l =>
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.actorName.toLowerCase().includes(search.toLowerCase()) ||
      l.targetType.toLowerCase().includes(search.toLowerCase()) ||
      l.details.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-3xl bg-[#0f172a] border border-divider-strong/80 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#141e33] border-b border-divider shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-purple-400" />
            <div>
              <h3 className="text-sm font-semibold text-secondary">System Audit & Compliance Log</h3>
              <p className="text-[10px] text-subtle">Chronological ledger of security and data mutations.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-subtle hover:text-primary-strong p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="p-3 bg-[#111726] border-b border-divider shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search audit actions, operators, changes..."
              className="w-full bg-surface border border-divider-strong/80 rounded px-2.5 py-1.5 pl-8 text-xs text-primary placeholder-slate-500 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {/* Logs List */}
        <div className="overflow-y-auto divide-y divide-slate-800/60 p-4 space-y-2 text-xs">
          {loading ? (
            <p className="py-8 text-center text-slate-500">Loading audit ledger...</p>
          ) : filteredLogs.length === 0 ? (
            <p className="py-8 text-center text-slate-500">No audit logs matching search.</p>
          ) : (
            filteredLogs.map(log => (
              <div key={log.id} className="pt-2 pb-2 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-purple-300">{log.action}</span>
                    <span className="px-1.5 py-0.5 rounded bg-surface-raised text-[10px] text-subtle font-mono">
                      {log.targetType}
                    </span>
                  </div>
                  <p className="text-muted text-[11px]">{log.details}</p>
                  <p className="text-[10px] text-slate-500">
                    Operator: <span className="text-muted font-medium">{log.actorName}</span>
                  </p>
                </div>
                <span className="text-[10px] font-mono text-slate-500 shrink-0">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#111726] border-t border-divider flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-surface-raised hover:bg-surface-elevated text-muted text-xs font-medium rounded border border-divider-strong cursor-pointer"
          >
            Close Ledger
          </button>
        </div>
      </div>
    </div>
  );
};
