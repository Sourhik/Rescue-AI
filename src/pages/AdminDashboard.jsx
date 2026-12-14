import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  AlertOctagon,
  CheckCircle2,
  Activity,
  Building2,
  BarChart3,
  RefreshCw,
  LogOut,
  Loader2,
  UserCheck,
} from 'lucide-react';
import { adminApi } from '../services/api/authApi';
import { useAuth } from '../context/AuthContext';
import { useEmergency } from '../context/EmergencyContext';
import { DEPARTMENTS, getDepartmentById } from '../data/departments';
import { StatusBadge } from '../components/StatusBadge';

const ADMIN_ACCEPTED = new Set([
  'ACCEPTED',
  'ACKNOWLEDGED',
  'TEAM_ASSIGNED',
  'ASSIGNED',
  'DISPATCHED',
  'ON_THE_WAY',
  'RESPONDING',
  'ARRIVED',
  'RESOLVED',
  'CLOSED',
]);

const ADMIN_RELEASED = new Set([
  'DISPATCHED',
  'ON_THE_WAY',
  'RESPONDING',
  'ARRIVED',
  'RESOLVED',
  'CLOSED',
]);

export const AdminDashboard = () => {
  const { authUser, logout } = useAuth();
  const { acceptEmergency, dispatchTeam, confirmArrival, resolveEmergency } = useEmergency();
  const navigate = useNavigate();

  const [tab, setTab] = useState('overview'); // overview | incidents | client-details | users | operators | departments
  const [clientSearch, setClientSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [operators, setOperators] = useState([]);
  const [incidents, setIncidents] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, us, ops, inc] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getUsers(),
        adminApi.getOperators(),
        adminApi.getIncidents(),
      ]);
      setOverview(ov.data || null);
      setUsers(us.data || []);
      setOperators(ops.data || []);
      setIncidents(inc.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load administrator telemetry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleUser = async (userId) => {
    try {
      await adminApi.toggleUser(userId);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdminIncidentAction = async (inc, actionType) => {
    try {
      const deptId = inc.selectedDepartment || 'police';
      const dept = getDepartmentById(deptId);
      if (actionType === 'accept') {
        await acceptEmergency(inc.emergencyId, deptId);
      } else if (actionType === 'release') {
        const defaultTeam = dept.teams?.[0] || {
          id: `${deptId.toUpperCase()}-01`,
          name: `${dept.shortName} Rapid Unit 1`,
          vehicle: 'Emergency Response Vehicle',
          officer: 'Command Squad',
        };
        await dispatchTeam(inc.emergencyId, deptId, defaultTeam);
      } else if (actionType === 'arrive') {
        await confirmArrival(inc.emergencyId, 'staff', deptId);
      } else if (actionType === 'resolve') {
        await resolveEmergency(inc.emergencyId, deptId);
      }
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not update incident status.');
    }
  };

  const totals = overview?.totals || {
    users: 0,
    operators: 0,
    departments: 13,
    incidents: 0,
    activeIncidents: 0,
    resolvedIncidents: 0,
    criticalIncidents: 0,
  };
  const deptBreakdown = overview?.departmentBreakdown || [];
  const maxDeptCount = Math.max(1, ...deptBreakdown.map((d) => d.count));

  return (
    <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
        {/* Top Admin Header */}
        <div className="bg-slate-950 text-white p-6 rounded-3xl shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-blue-400">
                Role-Protected System Control Center
              </div>
              <h1 className="text-2xl font-black">ResQue AI Admin Dashboard</h1>
              <p className="text-xs text-slate-400">
                Signed in as {authUser?.fullName || 'Administrator'} ({authUser?.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
            {error}
          </div>
        )}

        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {[
            { label: 'Registered Users', value: totals.users, icon: Users, color: 'text-blue-700 bg-blue-50' },
            { label: 'Total Incidents', value: totals.incidents, icon: Activity, color: 'text-slate-900 bg-slate-100' },
            { label: 'Active Incidents', value: totals.activeIncidents, icon: AlertOctagon, color: 'text-amber-700 bg-amber-50' },
            { label: 'Resolved Cases', value: totals.resolvedIncidents, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
            { label: 'Critical SOS', value: totals.criticalIncidents, icon: AlertOctagon, color: 'text-red-700 bg-red-50' },
            { label: 'Dept Operators', value: totals.operators, icon: UserCheck, color: 'text-indigo-700 bg-indigo-50' },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.label} className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 ${m.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="text-2xl font-black text-slate-900">{m.value}</div>
                <div className="text-[11px] font-bold text-slate-500 mt-0.5">{m.label}</div>
              </div>
            );
          })}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200">
          {[
            { id: 'overview', label: 'Analytics & Charts' },
            { id: 'incidents', label: `Incident Monitor (${incidents.length})` },
            { id: 'client-details', label: `Client SOS Details (${incidents.length})` },
            { id: 'users', label: `Users (${users.length})` },
            { id: 'operators', label: `Operators (${operators.length})` },
            { id: 'departments', label: '13 Departments' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                tab === t.id ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading && !overview ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
          </div>
        ) : null}

        {/* TAB 1: Department-Wise Analytics Chart */}
        {tab === 'overview' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                  <span>Department-Wise Incident Distribution</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Includes primary and multi-agency coordinated assignments across all 13 agencies.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {deptBreakdown.map((d) => {
                const widthPct = Math.round((d.count / maxDeptCount) * 100);
                return (
                  <div key={d.departmentId} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-800">{d.departmentName}</span>
                      <span className="font-mono text-slate-600">{d.count} incidents</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(widthPct, d.count > 0 ? 6 : 0)}%`,
                          backgroundColor: d.color || '#2563EB',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: Incident Monitor */}
        {tab === 'incidents' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-black">
                <tr>
                  <th className="p-4">Incident ID</th>
                  <th className="p-4">Client Name, Email & Phone</th>
                  <th className="p-4">SOS Date & Time</th>
                  <th className="p-4">Departments</th>
                  <th className="p-4">Accepted?</th>
                  <th className="p-4">Help Released?</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {incidents.map((inc) => {
                  const rawStatus = (inc.reportStatus || inc.status || 'SOS_RECEIVED').toUpperCase();
                  const accepted = ADMIN_ACCEPTED.has(rawStatus);
                  const released = ADMIN_RELEASED.has(rawStatus);
                  const rejected = rawStatus === 'REJECTED' || rawStatus === 'CANCELLED';
                  const resolved = rawStatus === 'RESOLVED' || rawStatus === 'CLOSED';
                  const createdDt = inc.createdAt ? new Date(inc.createdAt) : null;
                  const sosDateText =
                    inc.sosDate ||
                    (createdDt
                      ? createdDt.toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : '-');
                  const sosTimeText =
                    inc.sosTime ||
                    (createdDt
                      ? createdDt.toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })
                      : '-');
                  return (
                    <tr key={inc.emergencyId} className="hover:bg-slate-50">
                      <td className="p-4 font-mono font-black text-slate-900">
                        <div>{inc.emergencyId}</div>
                        <div className="text-[10px] font-bold text-slate-600 mt-0.5">{inc.emergencyType}</div>
                        <span className="text-[10px] font-black text-red-600">{inc.priority}</span>
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-slate-900">{inc.userName || 'Citizen Caller'}</div>
                        <div className="text-slate-600">{inc.userEmail || 'No email recorded'}</div>
                        <div className="text-slate-500 font-mono">{inc.phoneNumber || 'No phone recorded'}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-slate-900">{sosDateText}</div>
                        <div className="font-mono text-slate-500">{sosTimeText}</div>
                      </td>
                      <td className="p-4 font-semibold text-slate-700">
                        {[inc.selectedDepartment, ...(inc.additionalDepartmentSupport || [])]
                          .filter(Boolean)
                          .map((d) => d.toUpperCase())
                          .join(', ')}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            rejected
                              ? 'bg-red-50 text-red-700'
                              : accepted
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {rejected ? 'Rejected' : accepted ? 'Yes' : 'Waiting'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            released ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {released ? 'Yes' : 'Not Yet'}
                        </span>
                      </td>
                      <td className="p-4">
                        <StatusBadge status={rawStatus} size="sm" />
                        {(inc.arrivalConfirmation?.staffArrived || inc.arrivalConfirmation?.userArrived) && !resolved && !rejected && (
                          <div className="text-[10px] font-bold text-indigo-700 mt-1">
                            Arrive: {inc.arrivalConfirmation?.staffArrived ? 'Staff ✓' : 'Staff …'} · {inc.arrivalConfirmation?.userArrived ? 'User ✓' : 'User …'}
                          </div>
                        )}
                        {inc.feedback?.submittedAt && (
                          <div className="text-[10px] font-bold text-amber-700 mt-1">
                            ★ Team {inc.feedback.rescueTeamRating}/5 · Site {inc.feedback.websiteRating}/5
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {!accepted && !rejected && (
                            <button
                              type="button"
                              onClick={() => handleAdminIncidentAction(inc, 'accept')}
                              className="px-2.5 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-bold hover:bg-amber-100"
                            >
                              Accept SOS
                            </button>
                          )}
                          {!released && !rejected && (
                            <button
                              type="button"
                              onClick={() => handleAdminIncidentAction(inc, 'release')}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold hover:bg-emerald-100"
                            >
                              Release Help
                            </button>
                          )}
                          {!resolved && !rejected && !inc.arrivalConfirmation?.staffArrived && (
                            <button
                              type="button"
                              onClick={() => handleAdminIncidentAction(inc, 'arrive')}
                              className="px-2.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold hover:bg-indigo-100"
                            >
                              Staff Arrived
                            </button>
                          )}
                          {!resolved && !rejected && inc.arrivalConfirmation?.staffArrived && !inc.arrivalConfirmation?.userArrived && (
                            <span className="px-2 py-1 rounded-xl bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                              Staff Arrived ✓
                            </span>
                          )}
                          {!resolved && !rejected && (
                            <button
                              type="button"
                              onClick={() => handleAdminIncidentAction(inc, 'resolve')}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
                            >
                              Resolve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => navigate(`/sos-status?id=${inc.emergencyId}`)}
                            className="px-2.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 font-bold hover:bg-blue-100"
                          >
                            SOS Status
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2B: Client SOS Details Log */}
        {tab === 'client-details' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
              <div>
                <h2 className="text-sm font-black text-slate-900">
                  Stored Client SOS Details ({incidents.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Full record of Client Name, Email, Phone Number, SOS Date, SOS Time, and Department.
                </p>
              </div>
              <input
                type="text"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                placeholder="Search by client name, email, phone, or department..."
                className="w-full sm:w-80 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-black">
                  <tr>
                    <th className="p-4">SOS ID</th>
                    <th className="p-4">Client Name</th>
                    <th className="p-4">Client Email</th>
                    <th className="p-4">Phone Number</th>
                    <th className="p-4">SOS Date</th>
                    <th className="p-4">SOS Time</th>
                    <th className="p-4">Department</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {incidents
                    .filter((inc) => {
                      const q = clientSearch.trim().toLowerCase();
                      if (!q) return true;
                      const depts = [inc.selectedDepartment, ...(inc.additionalDepartmentSupport || [])]
                        .filter(Boolean)
                        .join(' ')
                        .toLowerCase();
                      return (
                        (inc.emergencyId || '').toLowerCase().includes(q) ||
                        (inc.userName || '').toLowerCase().includes(q) ||
                        (inc.userEmail || '').toLowerCase().includes(q) ||
                        (inc.phoneNumber || '').toLowerCase().includes(q) ||
                        depts.includes(q)
                      );
                    })
                    .map((inc) => {
                      const rawStatus = (inc.reportStatus || inc.status || 'SOS_RECEIVED').toUpperCase();
                      const createdDt = inc.createdAt ? new Date(inc.createdAt) : null;
                      const sosDateText =
                        inc.sosDate ||
                        (createdDt
                          ? createdDt.toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '-');
                      const sosTimeText =
                        inc.sosTime ||
                        (createdDt
                          ? createdDt.toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })
                          : '-');
                      const primaryDeptName = getDepartmentById(inc.selectedDepartment)?.name || inc.selectedDepartment;
                      const extraDeptNames = (inc.additionalDepartmentSupport || []).map(
                        (d) => getDepartmentById(d)?.shortName || d.toUpperCase()
                      );

                      return (
                        <tr key={`client-${inc.emergencyId}`} className="hover:bg-slate-50">
                          <td className="p-4 font-mono font-black text-slate-900">
                            <div>{inc.emergencyId}</div>
                            <span className="text-[10px] font-bold text-red-600">{inc.priority || 'SOS'}</span>
                          </td>
                          <td className="p-4 font-bold text-slate-900">{inc.userName || 'Citizen Caller'}</td>
                          <td className="p-4 text-slate-700">{inc.userEmail || '-'}</td>
                          <td className="p-4 font-mono text-slate-700">{inc.phoneNumber || '-'}</td>
                          <td className="p-4 font-semibold text-slate-800">{sosDateText}</td>
                          <td className="p-4 font-mono text-slate-700">{sosTimeText}</td>
                          <td className="p-4">
                            <span className="font-bold text-slate-900">{primaryDeptName}</span>
                            {extraDeptNames.length > 0 && (
                              <div className="text-[10px] text-slate-500">+ {extraDeptNames.join(', ')}</div>
                            )}
                          </td>
                          <td className="p-4">
                            <StatusBadge status={rawStatus} size="sm" />
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: User Management */}
        {tab === 'users' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-black">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Email / Phone</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">City</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="p-4 font-bold text-slate-900">{u.fullName}</td>
                    <td className="p-4 text-slate-600">
                      {u.email} • {u.phoneNumber}
                    </td>
                    <td className="p-4 font-bold uppercase text-blue-700">{u.role}</td>
                    <td className="p-4 text-slate-600">{u.city || '-'}</td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          u.isActive !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {u.isActive !== false ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="p-4">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleToggleUser(u._id)}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-800"
                        >
                          {u.isActive !== false ? 'Disable' : 'Enable'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: Operators */}
        {tab === 'operators' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {operators.map((op) => (
              <div key={op.operatorId} className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs">
                <div className="text-[10px] font-black uppercase text-blue-700">{op.departmentId}</div>
                <div className="text-sm font-black text-slate-900 mt-0.5">{op.operatorName}</div>
                <div className="text-xs text-slate-500 mt-1">{op.email}</div>
                <div className="text-[11px] font-mono text-slate-400 mt-1">
                  ID: {op.operatorId} • Badge: {op.badgeNumber}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: 13 Departments */}
        {tab === 'departments' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DEPARTMENTS.filter((d) => d.id !== 'other').map((d) => (
              <div key={d.id} className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-sm text-slate-900">{d.name}</span>
                  <span className="text-xs font-mono font-bold text-blue-700">{d.hotline}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{d.description}</p>
                <div className="text-[11px] text-slate-600 font-semibold mt-2">
                  Teams: {d.teams?.length || 0} • Emergency Line: {d.hotline}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
