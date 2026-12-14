import React from 'react';
import { AlertOctagon, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';

export const ToastNotification = () => {
  const { toasts, removeToast } = useEmergency();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[99999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const isSOS = toast.type === 'sos';
        const isSuccess = toast.type === 'success';
        const isWarning = toast.type === 'warning';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-2xl shadow-2xl border-2 flex items-start gap-3 transform transition-all duration-300 animate-slide-up ${
              isSOS
                ? 'bg-slate-950 text-white border-red-500 shadow-red-500/20 ring-2 ring-red-500/40'
                : isSuccess
                ? 'bg-slate-950 text-white border-emerald-500 shadow-emerald-500/20'
                : isWarning
                ? 'bg-slate-950 text-white border-amber-500 shadow-amber-500/20'
                : 'bg-slate-950 text-white border-blue-500 shadow-blue-500/20'
            }`}
          >
            {/* Icon */}
            <div className="shrink-0 mt-0.5">
              {isSOS ? (
                <div className="w-8 h-8 rounded-xl bg-red-600/30 text-red-500 flex items-center justify-center animate-pulse">
                  <AlertOctagon className="w-5 h-5" />
                </div>
              ) : isSuccess ? (
                <div className="w-8 h-8 rounded-xl bg-emerald-600/30 text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              ) : isWarning ? (
                <div className="w-8 h-8 rounded-xl bg-amber-600/30 text-amber-400 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center">
                  <Info className="w-5 h-5" />
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <h5
                className={`text-xs font-black uppercase tracking-wider ${
                  isSOS ? 'text-red-400' : isSuccess ? 'text-emerald-400' : isWarning ? 'text-amber-400' : 'text-blue-400'
                }`}
              >
                {toast.title}
              </h5>
              <p className="text-xs text-slate-300 mt-0.5 leading-snug font-medium">
                {toast.message}
              </p>
            </div>

            {/* Dismiss Button */}
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
