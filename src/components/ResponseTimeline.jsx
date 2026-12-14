import React from 'react';
import { Check, Clock, Radio, Shield, Truck, MapPin, CheckCircle2 } from 'lucide-react';

const STEP_ORDER = [
  { key: 'SOS_RECEIVED', label: 'SOS Received', icon: Radio },
  { key: 'ACKNOWLEDGED', label: 'Department Alerted', icon: Shield },
  { key: 'TEAM_ASSIGNED', label: 'Team Accepted', icon: Check },
  { key: 'DISPATCHED', label: 'Team Dispatched', icon: Truck },
  { key: 'ON_THE_WAY', label: 'On The Way', icon: Truck },
  { key: 'ARRIVED', label: 'Arrived at Scene', icon: MapPin },
  { key: 'RESOLVED', label: 'Emergency Resolved', icon: CheckCircle2 }
];

export const ResponseTimeline = ({ emergency }) => {
  if (!emergency) return null;

  const currentStatus = emergency.status || 'SOS_RECEIVED';
  const timelineLogs = emergency.timeline || [];

  // Determine active step index (map ACCEPTED to ACKNOWLEDGED for backend parity)
  const normalizedStatus = currentStatus === 'ACCEPTED' ? 'ACKNOWLEDGED' : currentStatus;
  const currentIndex = STEP_ORDER.findIndex((s) => s.key === normalizedStatus);
  const activeIdx = currentIndex >= 0 ? currentIndex : 0;

  return (
    <div className="response-timeline-container bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <span>📡</span> Live Response Progress
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time status updates broadcasted directly from incident command
          </p>
        </div>

        <div className="text-right">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Incident ID
          </span>
          <span className="text-xs font-black font-mono text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            {emergency.emergencyId}
          </span>
        </div>
      </div>

      {/* Visual Stepper Tracker */}
      <div className="relative mb-8">
        <div className="hidden md:flex items-center justify-between relative">
          {/* Connecting Track Line */}
          <div className="absolute top-5 left-6 right-6 h-1 bg-slate-200 -z-0">
            <div
              className="h-full bg-gradient-to-r from-red-600 via-blue-600 to-emerald-600 transition-all duration-700"
              style={{
                width: `${(activeIdx / (STEP_ORDER.length - 1)) * 100}%`
              }}
            />
          </div>

          {STEP_ORDER.map((step, idx) => {
            const isCompleted = idx < activeIdx;
            const isCurrent = idx === activeIdx;
            const isPending = idx > activeIdx;
            const Icon = step.icon;

            return (
              <div key={step.key} className="flex flex-col items-center relative z-10 w-24">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 shadow-md ${
                    isCompleted
                      ? 'bg-emerald-600 text-white ring-4 ring-emerald-100'
                      : isCurrent
                      ? 'bg-red-600 text-white ring-4 ring-red-200 animate-pulse scale-110'
                      : 'bg-white border-2 border-slate-300 text-slate-400'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-5 h-5 stroke-[3]" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </div>

                <span
                  className={`text-[11px] text-center mt-2 font-bold leading-tight ${
                    isCurrent
                      ? 'text-red-600 font-extrabold'
                      : isCompleted
                      ? 'text-slate-900'
                      : 'text-slate-400'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Mobile Vertical Stepper View */}
        <div className="md:hidden space-y-4">
          {STEP_ORDER.map((step, idx) => {
            const isCompleted = idx < activeIdx;
            const isCurrent = idx === activeIdx;
            const isPending = idx > activeIdx;
            const Icon = step.icon;

            return (
              <div key={step.key} className="flex items-center gap-3">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                    isCompleted
                      ? 'bg-emerald-600 text-white'
                      : isCurrent
                      ? 'bg-red-600 text-white ring-4 ring-red-100 animate-pulse'
                      : 'bg-slate-100 border border-slate-300 text-slate-400'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4 stroke-[3]" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                </div>

                <div className="flex-1">
                  <div
                    className={`text-xs font-bold ${
                      isCurrent
                        ? 'text-red-600 font-extrabold'
                        : isCompleted
                        ? 'text-slate-900'
                        : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </div>
                </div>

                {isCurrent && (
                  <span className="text-[10px] font-extrabold bg-red-100 text-red-700 px-2 py-0.5 rounded-full animate-pulse">
                    CURRENT STATE
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Incident Command Log Feed */}
      <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-500" /> Operational Dispatch Activity Log
        </h4>

        <div className="space-y-2.5">
          {timelineLogs.map((log, i) => (
            <div
              key={i}
              className="flex items-start gap-3 p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-xs"
            >
              <span className="text-[11px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded shrink-0">
                {log.time}
              </span>
              <div className="flex-1 text-xs text-slate-800 font-medium">
                {log.note}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
