import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, KeyRound, Sparkles, Loader2 } from 'lucide-react';
import { DEPARTMENTS, getDepartmentById } from '../data/departments';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';
import { IconRenderer } from '../components/IconRenderer';

export const DepartmentLogin = () => {
  const navigate = useNavigate();
  const { setActiveDepartment, addToast } = useEmergency();
  const { loginOperator } = useAuth();
  const [selectedDeptId, setSelectedDeptId] = useState('fire');
  const [passcode, setPasscode] = useState('Operator@123');
  const [operatorEmail, setOperatorEmail] = useState('fire.operator@rescueai.demo');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const selectedDept = getDepartmentById(selectedDeptId);

  const handleDeptChange = (deptId) => {
    setSelectedDeptId(deptId);
    setOperatorEmail(`${deptId}.operator@rescueai.demo`);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await loginOperator({
        departmentId: selectedDeptId,
        email: operatorEmail,
        password: passcode,
      });
      setActiveDepartment(selectedDeptId);
      addToast({
        title: 'Operator Authenticated',
        message: `Signed in to ${selectedDept.name} Command Console.`,
        type: 'success',
      });
      navigate('/department/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid operator credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickLogin = async (deptId) => {
    setSubmitting(true);
    setError('');
    try {
      await loginOperator({
        departmentId: deptId,
        email: `${deptId}.operator@rescueai.demo`,
        password: 'Operator@123',
      });
      setSelectedDeptId(deptId);
      setActiveDepartment(deptId);
      navigate('/department/dashboard');
    } catch (err) {
      setError(err.message || 'Quick demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="department-login-page min-h-screen bg-slate-950 text-white flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[350px] blur-[140px] rounded-full pointer-events-none transition-all duration-700 opacity-20"
        style={{ backgroundColor: selectedDept.color }}
      />

      <div className="max-w-md w-full mx-auto space-y-6 relative z-10">
        <div className="text-center">
          <div
            className="w-16 h-16 rounded-3xl mx-auto flex items-center justify-center text-white shadow-xl mb-4"
            style={{ backgroundColor: selectedDept.color }}
          >
            <IconRenderer name={selectedDept.icon} size={32} color="#ffffff" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-bold text-slate-400 mb-2">
            <span>OFFICIAL DEMO OPERATOR ACCESS</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          </div>

          <h1 className="text-3xl font-black text-white tracking-tight">
            {selectedDept.name} Portal
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Authenticated JWT operator console & multi-agency incident command
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="bg-slate-900/90 backdrop-blur-xl p-7 rounded-3xl border border-slate-800 shadow-2xl space-y-4"
        >
          {error && (
            <div className="p-3 rounded-xl bg-red-950/70 border border-red-700 text-xs font-bold text-red-200">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Select Responding Department
            </label>
            <select
              value={selectedDeptId}
              onChange={(e) => handleDeptChange(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-700 text-sm font-bold text-white focus:outline-none focus:border-red-500"
            >
              {DEPARTMENTS.filter((d) => d.id !== 'other').map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name} ({dept.hotline})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Operator Email
            </label>
            <input
              type="email"
              required
              value={operatorEmail}
              onChange={(e) => setOperatorEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-700 text-sm font-semibold text-white focus:outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Operator Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-950 border border-slate-700 text-sm font-semibold text-white focus:outline-none focus:border-red-500"
              />
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              Demo Operator Password pre-filled (`Operator@123`) for demonstration only.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 rounded-2xl font-black text-sm uppercase tracking-wider text-white shadow-xl flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            style={{ backgroundColor: selectedDept.color }}
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>ACCESS COMMAND CONSOLE</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="bg-slate-900/50 p-5 rounded-3xl border border-slate-800/80">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Quick Demo: 1-Click Authenticated Jump
          </div>

          <div className="grid grid-cols-3 gap-2">
            {DEPARTMENTS.slice(0, 9).map((d) => (
              <button
                key={d.id}
                type="button"
                disabled={submitting}
                onClick={() => handleQuickLogin(d.id)}
                className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] font-bold text-slate-300 hover:text-white truncate transition-all text-left flex items-center gap-1.5"
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                <span className="truncate">{d.shortName}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="text-center">
          <Link to="/" className="text-xs text-slate-400 hover:text-white font-bold underline">
            ← Return to Citizen Public App
          </Link>
        </div>
      </div>
    </div>
  );
};
