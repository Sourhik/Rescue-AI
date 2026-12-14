import React, { useState } from 'react';
import {
  AlertOctagon,
  Phone,
  MapPin,
  Clock,
  Shield,
  Check,
  Truck,
  Image as ImageIcon,
  ExternalLink,
  CheckCircle2,
  BrainCircuit,
  XCircle,
  MessageSquarePlus,
  Clock3,
  Star,
} from 'lucide-react';
import { getDepartmentById } from '../data/departments';
import { StatusBadge } from './StatusBadge';
import { TeamDispatchModal } from './TeamDispatchModal';

export const AlertCard = ({
  emergency,
  currentDeptId = 'fire',
  onAccept,
  onReject,
  onDispatch,
  onArrive,
  onUpdateStatus,
  onResolve,
  onViewLocation
}) => {
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteStatus, setNoteStatus] = useState('ON_THE_WAY');

  if (!emergency) return null;

  const isSOS = ['SOS', 'CRITICAL'].includes(String(emergency.priority || '').toUpperCase());
  const isPrimaryDept = emergency.primaryDepartment?.toLowerCase() === currentDeptId?.toLowerCase();
  const primaryDeptObj = getDepartmentById(emergency.primaryDepartment);
  const currentDeptObj = getDepartmentById(currentDeptId);

  const additionalDepts = (emergency.additionalDepartments || []).map((id) => getDepartmentById(id));
  const timeFormatted = new Date(emergency.emergencyTime).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });
  const arrival = emergency.arrivalConfirmation || {};
  const staffArrived = Boolean(arrival.staffArrived);
  const userArrived = Boolean(arrival.userArrived);
  const isClosed = ['RESOLVED', 'CLOSED', 'REJECTED', 'CANCELLED'].includes(
    String(emergency.status || '').toUpperCase()
  );

  return (
    <div
      className={`alert-card relative bg-white rounded-3xl border-2 transition-all duration-300 shadow-md hover:shadow-lg overflow-hidden ${
        isSOS
          ? 'border-red-500 ring-2 ring-red-100'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Alert Card Header */}
      <div
        className={`px-5 py-3.5 flex items-center justify-between text-white ${
          isSOS
            ? 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700'
            : 'bg-gradient-to-r from-slate-950 to-slate-900'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {isSOS ? (
            <div className="w-7 h-7 rounded-lg bg-white/20 backdrop-blur-md flex items-center justify-center animate-pulse">
              <AlertOctagon className="w-4 h-4 text-white" />
            </div>
          ) : (
            <Shield className="w-4 h-4 text-slate-400" />
          )}

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black tracking-wider uppercase">
                {isSOS ? '🔴 CRITICAL SOS' : '🟠 STANDARD EMERGENCY'}
              </span>
              <span className="font-mono text-xs font-black bg-black/25 px-2 py-0.5 rounded border border-white/20">
                {emergency.emergencyId}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-white/90">
          <Clock className="w-3.5 h-3.5" />
          <span>{timeFormatted}</span>
        </div>
      </div>

      {/* Role Banner: Primary vs Additional Request */}
      <div
        className={`px-5 py-2 text-xs font-bold flex items-center justify-between border-b ${
          isPrimaryDept
            ? 'bg-red-50 text-red-900 border-red-100'
            : 'bg-amber-50 text-amber-900 border-amber-200'
        }`}
      >
        <div className="flex items-center gap-1.5">
          {isPrimaryDept ? (
            <span>🚨 PRIMARY EMERGENCY DISPATCH</span>
          ) : (
            <span>
              ⚡ ADDITIONAL ASSISTANCE REQUEST (Primary: {primaryDeptObj.name})
            </span>
          )}
        </div>

        <StatusBadge status={emergency.status} size="sm" />
      </div>

      {/* Main Alert Card Content */}
      <div className="p-5 space-y-4">
        {/* Caller Info & Incident Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Citizen / Caller
            </div>
            <div className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <span>👤 {emergency.user?.name || 'Anonymous Citizen'}</span>
            </div>
            <div className="text-xs font-bold text-slate-600 flex items-center gap-1 mt-0.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span>{emergency.user?.phone || 'No phone recorded'}</span>
            </div>
          </div>

          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Incident Category
            </div>
            <div
              className="text-sm font-black flex items-center gap-1.5"
              style={{ color: currentDeptObj.color }}
            >
              <span>● {emergency.emergencyType}</span>
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
              <span className="truncate">{emergency.address?.area || emergency.location?.address}</span>
            </div>
          </div>
        </div>

        {/* Description */}
        <div>
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Incident Description
          </div>
          <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/80 leading-relaxed font-medium">
            "{emergency.description}"
          </p>
        </div>

        {/* AI EMERGENCY SUMMARY FOR OPERATORS */}
        <div className="bg-purple-50/70 p-3.5 rounded-2xl border border-purple-200 text-xs">
          <div className="flex items-center gap-1.5 font-extrabold text-purple-900 uppercase tracking-wider text-[10px] mb-1">
            <BrainCircuit className="w-3.5 h-3.5 text-purple-600" />
            <span>AI Incident Intelligence Summary</span>
          </div>
          <p className="text-purple-950 font-medium leading-snug">
            {emergency.aiSummary || `Situation requires prompt mobilization of ${primaryDeptObj.name}. Coordinated ambulance staging suggested.`}
          </p>
        </div>

        {/* Coordinated Departments */}
        {additionalDepts.length > 0 && (
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Coordinated Units:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {additionalDepts.map((d) => (
                <span
                  key={d.id}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg border shadow-xs inline-flex items-center gap-1"
                  style={{
                    backgroundColor: d.lightColor || '#F8FAFC',
                    color: d.color,
                    borderColor: `${d.color}40`
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: d.color }} />
                  {d.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Attached Photos / Evidence Media */}
        {emergency.media && emergency.media.length > 0 && (
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <ImageIcon className="w-3 h-3 text-slate-500" /> Attached Incident Evidence ({emergency.media.length})
            </div>
            <div className="flex gap-2">
              {emergency.media.map((m, idx) => (
                <a
                  key={idx}
                  href={m.url}
                  target="_blank"
                  rel="noreferrer"
                  className="w-14 h-14 rounded-xl overflow-hidden border border-slate-300 relative group/img shadow-xs"
                >
                  <img src={m.url} alt="Evidence" className="w-full h-full object-cover group-hover/img:scale-110 transition-transform" />
                  <span className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity text-white">
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Shared Multi-Agency Timeline Preview */}
        {Array.isArray(emergency.timeline) && emergency.timeline.length > 0 && (
          <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/80 space-y-1.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <Clock3 className="w-3 h-3 text-blue-600" />
              <span>Shared Multi-Agency Timeline ({emergency.timeline.length} updates)</span>
            </div>
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {emergency.timeline.slice(-3).map((item, idx) => (
                <div key={idx} className="text-[11px] text-slate-700 flex items-start gap-1.5">
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">{item.time}</span>
                  <span className="font-semibold">{item.note}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dual Arrival Confirmation Status Strip */}
        {(staffArrived || userArrived) && !['REJECTED', 'CANCELLED'].includes(String(emergency.status || '').toUpperCase()) && (
          <div className="rounded-2xl p-3 border border-indigo-200 bg-indigo-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-black text-indigo-950">2-Way Arrival Chain:</div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-1 rounded-lg font-bold ${staffArrived ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-slate-600 border border-slate-200'}`}>
                Staff: {staffArrived ? 'Arrived ✓' : 'Pending'}
              </span>
              <span className={`px-2.5 py-1 rounded-lg font-bold ${userArrived ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-slate-600 border border-slate-200'}`}>
                Citizen: {userArrived ? 'Arrived ✓' : 'Waiting'}
              </span>
            </div>
          </div>
        )}

        {/* Citizen Ratings Summary (if submitted) */}
        {emergency.feedback?.submittedAt && (
          <div className="rounded-2xl p-3 border border-amber-200 bg-amber-50 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-black text-amber-900 flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> Citizen Feedback
            </span>
            <span className="font-bold text-amber-950">
              Rescue Team: {emergency.feedback.rescueTeamRating}/5 ★ · Website: {emergency.feedback.websiteRating}/5 ★
            </span>
          </div>
        )}

        {/* Inline Reject With Reason Box */}
        {rejectOpen && (
          <div className="p-3 rounded-2xl bg-red-50 border border-red-200 space-y-2">
            <label className="block text-[11px] font-bold text-red-900">
              Rejection Reason (Required)
            </label>
            <input
              type="text"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Outside jurisdiction, duplicate report, incorrect department..."
              className="w-full px-3 py-2 rounded-xl border border-red-200 bg-white text-xs font-semibold"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectOpen(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!rejectReason.trim()}
                onClick={() => {
                  if (onReject) onReject(emergency.emergencyId, currentDeptId, rejectReason.trim());
                  setRejectOpen(false);
                  setRejectReason('');
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-black text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        )}

        {/* Inline Operator Status & Note Update Box */}
        {noteOpen && (
          <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={noteStatus}
                onChange={(e) => setNoteStatus(e.target.value)}
                className="px-3 py-2 rounded-xl border border-blue-200 bg-white text-xs font-bold text-slate-900"
              >
                <option value="ASSIGNED">Assigned</option>
                <option value="ON_THE_WAY">Responding / On The Way</option>
                <option value="ARRIVED">Arrived at Scene</option>
                <option value="RESOLVED">Resolved</option>
              </select>
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add operator note for shared timeline..."
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteOpen(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onUpdateStatus) {
                    onUpdateStatus(emergency.emergencyId, noteStatus, noteText.trim(), currentDeptId);
                  }
                  setNoteOpen(false);
                  setNoteText('');
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-black text-white bg-blue-600 hover:bg-blue-700"
              >
                Save Status Update
              </button>
            </div>
          </div>
        )}

        {/* Action Button Bar */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onViewLocation && onViewLocation(emergency)}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 border border-slate-200"
            >
              <MapPin className="w-3.5 h-3.5 text-red-600" /> View Map
            </button>

            <a
              href={`tel:${emergency.user?.phone}`}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 border border-slate-200"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-600" /> Call Caller
            </a>
          </div>

          <div className="flex items-center gap-2 flex-wrap ml-auto">
            {['SOS_RECEIVED', 'SUBMITTED', 'RECEIVED', 'PENDING'].includes(
              String(emergency.status || '').toUpperCase()
            ) && (
              <button
                type="button"
                onClick={() => onAccept(emergency.emergencyId, currentDeptId)}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
              >
                <Check className="w-4 h-4" /> Accept
              </button>
            )}

            {onReject && !['RESOLVED', 'CLOSED', 'REJECTED', 'CANCELLED'].includes(emergency.status) && (
              <button
                type="button"
                onClick={() => setRejectOpen(!rejectOpen)}
                className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold rounded-xl text-xs flex items-center gap-1"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
            )}

            {onUpdateStatus && !['RESOLVED', 'CLOSED', 'CANCELLED'].includes(emergency.status) && (
              <button
                type="button"
                onClick={() => setNoteOpen(!noteOpen)}
                className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold rounded-xl text-xs flex items-center gap-1"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" /> Status / Note
              </button>
            )}

            {!isClosed && (
              <button
                type="button"
                onClick={() => setDispatchModalOpen(true)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-red-600/30 transition-all active:scale-95"
              >
                <Truck className="w-4 h-4" /> Assign / Dispatch
              </button>
            )}

            {onArrive && !isClosed && (
              staffArrived ? (
                <span className="px-3 py-2 bg-indigo-50 text-indigo-800 border border-indigo-200 font-black rounded-xl text-xs inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                  {userArrived ? 'Both Arrived ✓' : 'Staff Arrived ✓ (Waiting User)'}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onArrive(emergency.emergencyId, currentDeptId)}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
                  title="Confirm rescue team arrived at scene (completes SOS once citizen also confirms)"
                >
                  <MapPin className="w-3.5 h-3.5" /> Arrived
                </button>
              )
            )}

            {!isClosed && (
              <button
                type="button"
                onClick={() => onResolve(emergency.emergencyId, currentDeptId)}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all active:scale-95"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Team Dispatch Modal */}
      <TeamDispatchModal
        isOpen={dispatchModalOpen}
        onClose={() => setDispatchModalOpen(false)}
        emergency={emergency}
        deptId={currentDeptId}
        onConfirmDispatch={(id, dId, team, note) => {
          onDispatch(id, dId, team, note);
        }}
      />
    </div>
  );
};
