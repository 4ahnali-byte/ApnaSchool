import React from 'react';
import { Cloud, CloudOff, RefreshCw, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { SyncStatus } from '../lib/localFirstStorage';

interface SyncStatusBadgeProps {
  isOnline: boolean;
  syncStatus: SyncStatus;
  pendingCount: number;
  failedCount: number;
  isSyncing?: boolean;
  onRetrySync?: () => void;
}

export const SyncStatusBadge: React.FC<SyncStatusBadgeProps> = ({
  isOnline,
  syncStatus,
  pendingCount,
  failedCount,
  isSyncing = false,
  onRetrySync,
}) => {
  const getStatusConfig = () => {
    if (syncStatus === 'Failed' || failedCount > 0) {
      return {
        label: `Failed (${failedCount})`,
        icon: <AlertTriangle className="w-3.5 h-3.5 text-red-600" />,
        classes: 'bg-red-50 text-red-700 border-red-200',
      };
    }
    if (syncStatus === 'Pending' || pendingCount > 0) {
      return {
        label: `Pending (${pendingCount})`,
        icon: <Clock className="w-3.5 h-3.5 text-amber-600" />,
        classes: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    }
    return {
      label: 'Synced',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  };

  const cfg = getStatusConfig();

  return (
    <div className="inline-flex items-center gap-2 text-xs font-medium">
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
          isOnline
            ? 'bg-slate-50 text-slate-700 border-slate-200'
            : 'bg-slate-800 text-white border-slate-700'
        }`}
        title={isOnline ? 'Connected' : 'Offline — using encrypted local cache'}
      >
        {isOnline ? <Cloud className="w-3 h-3 text-emerald-500" /> : <CloudOff className="w-3 h-3 text-amber-400" />}
        <span>{isOnline ? 'Online' : 'Offline'}</span>
      </span>

      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${cfg.classes}`}>
        {cfg.icon}
        <span>{cfg.label}</span>
      </span>

      {(failedCount > 0 || pendingCount > 0) && isOnline && onRetrySync && (
        <button
          type="button"
          onClick={onRetrySync}
          disabled={isSyncing}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 transition-colors cursor-pointer"
          title="Retry synchronization"
        >
          <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{isSyncing ? 'Syncing...' : 'Retry'}</span>
        </button>
      )}
    </div>
  );
};
