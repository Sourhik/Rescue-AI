import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, Lock, Mail, User, Phone, MapPin, Loader2, ShieldCheck, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEmergency } from '../context/EmergencyContext';
import { useGeolocation } from '../hooks/useGeolocation';

export const AuthPage = ({ defaultMode = 'login' }) => {
  const [mode, setMode] = useState(defaultMode);
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register } = useAuth();
  const { addToast, setCurrentUser, currentUser } = useEmergency();
  const {
    latitude,
    longitude,
    address,
    loading: detectingLoc,
    getCurrentLocation,
  } = useGeolocation(true);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Registration & detected profile fields
  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [phoneNumber, setPhoneNumber] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState(currentUser?.country || 'India');
  const [stateName, setStateName] = useState(currentUser?.state || '');
  const [city, setCity] = useState(currentUser?.city || '');
  const [area, setArea] = useState(currentUser?.area || '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from || '/';

  // Auto-fill Country, State, City, Area/Locality whenever GPS / network location detects them
  useEffect(() => {
    if (address) {
      if (address.country) setCountry(address.country);
      if (address.state) setStateName(address.state);
      if (address.city) setCity(address.city);
      if (address.area) setArea(address.area);
    }
  }, [address]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await login({
        identifier,
        password,
        country,
        state: stateName,
        city,
        area,
        areaLocality: area,
        gpsLatitude: latitude,
        gpsLongitude: longitude,
      });
      if (res.user) {
        setCurrentUser((prev) => ({
          ...prev,
          name: res.user.fullName || prev.name,
          phone: res.user.phoneNumber || prev.phone,
          email: res.user.email || prev.email,
          country: res.user.country || country || prev.country,
          state: res.user.state || stateName || prev.state,
          city: res.user.city || city || prev.city,
          area: res.user.areaLocality || area || prev.area,
        }));
      }
      addToast({ title: 'Welcome Back', message: `Signed in as ${res.user?.fullName}.`, type: 'success' });
      navigate(res.user?.role === 'admin' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await register({
        fullName,
        phoneNumber,
        email,
        password,
        country,
        state: stateName,
        city,
        area,
        areaLocality: area,
        gpsLatitude: latitude,
        gpsLongitude: longitude,
      });
      if (res.user) {
        setCurrentUser((prev) => ({
          ...prev,
          name: res.user.fullName,
          phone: res.user.phoneNumber,
          email: res.user.email,
          country: res.user.country,
          state: res.user.state,
          city: res.user.city,
          area: res.user.areaLocality,
        }));
      }
      addToast({ title: 'Account Created', message: 'Registration complete and signed in.', type: 'success' });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F8] py-8 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-lg space-y-5 animate-fade-in">
        {/* Branding Card */}
        <div className="ios-card p-6 sm:p-8 space-y-5">
          <div className="text-center">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#E96F75] to-[#D94F59] text-white flex items-center justify-center mx-auto shadow-md mb-3">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-black text-[#292929]">
              {mode === 'login' ? 'Sign In to ResQue AI' : 'Create ResQue AI Account'}
            </h1>
            <p className="text-xs text-[#929292] mt-1">
              One Touch. 13 Departments. Faster Help.
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-xl text-xs font-black transition-all ${
                mode === 'login'
                  ? 'bg-white text-[#D94F59] shadow-xs'
                  : 'text-[#929292] hover:text-[#292929]'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 rounded-xl text-xs font-black transition-all ${
                mode === 'register'
                  ? 'bg-white text-[#D94F59] shadow-xs'
                  : 'text-[#929292] hover:text-[#292929]'
              }`}
            >
              Register
            </button>
          </div>

          {from === '/admin' && (
            <div className="p-3.5 rounded-2xl bg-slate-900 text-white text-xs flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Admin Panel Access:</strong> Sign in with your administrator email and password.
              </span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1">
                  Email or Phone Number
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#929292] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="citizen@rescueai.demo"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#929292] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                  />
                </div>
              </div>

              {/* Auto-Detected Location Summary Stored on Login */}
              <div className="p-3.5 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#292929] flex items-center gap-1.5">
                    {latitude != null ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <MapPin className="w-3.5 h-3.5 text-[#D94F59]" />
                    )}
                    <span>Auto-Detected Location (Stored on Sign In)</span>
                  </span>
                  <button
                    type="button"
                    onClick={getCurrentLocation}
                    disabled={detectingLoc}
                    className="text-[11px] font-extrabold text-[#D94F59] hover:underline flex items-center gap-1"
                  >
                    <RefreshCw className={`w-3 h-3 ${detectingLoc ? 'animate-spin' : ''}`} />
                    <span>{detectingLoc ? 'Detecting...' : 'Refresh'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Country"
                    className="px-2.5 py-1.5 rounded-xl border border-[#F4DFE1] bg-white font-semibold text-[#292929]"
                  />
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    className="px-2.5 py-1.5 rounded-xl border border-[#F4DFE1] bg-white font-semibold text-[#292929]"
                  />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="px-2.5 py-1.5 rounded-xl border border-[#F4DFE1] bg-white font-semibold text-[#292929]"
                  />
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="Area / Locality"
                    className="px-2.5 py-1.5 rounded-xl border border-[#F4DFE1] bg-white font-semibold text-[#292929]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Sign In Securely</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-[#6b7280]">
                  Location fields auto-fill from GPS/Network
                </span>
                <button
                  type="button"
                  onClick={getCurrentLocation}
                  disabled={detectingLoc}
                  className="text-[11px] font-extrabold text-[#D94F59] hover:underline flex items-center gap-1"
                >
                  <RefreshCw className={`w-3 h-3 ${detectingLoc ? 'animate-spin' : ''}`} />
                  <span>{detectingLoc ? 'Detecting...' : 'Auto-Detect'}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">Full Name *</label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-[#929292] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full pl-9 pr-3 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">Phone Number *</label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-[#929292] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full pl-9 pr-3 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full px-3.5 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">Country</label>
                  <input
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">State</label>
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="West Bengal"
                    className="w-full px-3.5 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Kolkata"
                    className="w-full px-3.5 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">Area / Locality</label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-[#929292] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="Locality"
                      className="w-full pl-9 pr-3 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-2 disabled:opacity-60 mt-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Create Account & Continue</span>
              </button>
            </form>
          )}
          <div className="text-center pt-2 border-t border-[#F4DFE1]">
            <Link to="/department-login" className="text-xs font-bold text-[#D94F59] hover:underline">
              Department Operator? Sign in at Department Portal →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
