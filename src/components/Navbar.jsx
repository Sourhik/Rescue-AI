import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Navigation,
  Volume2,
  VolumeX,
  Menu,
  X,
  Sparkles,
  Building2,
  MapPin,
  Phone,
  User,
  Home,
  LogOut,
  LogIn,
} from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';
import { QuickSOSModal } from './QuickSOSModal';
import { AIAssistantModal } from './AIAssistantModal';
import { NotificationCenter } from './NotificationCenter';
import { filterEmergenciesForUser } from '../utils/userEmergencyScope';

export const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickSOSOpen, setQuickSOSOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const { audioMuted, toggleAudio, emergencies } = useEmergency();
  const { isAuthenticated, role, authUser, logout } = useAuth();
  const firstName = (authUser?.fullName || authUser?.name || '').split(' ')[0];

  const userEmergencies = filterEmergenciesForUser(emergencies, authUser, role, { strictOwn: true });
  const activeCount = userEmergencies.filter(
    (e) => !['RESOLVED', 'CLOSED', 'CANCELLED', 'REJECTED'].includes(String(e.status || '').toUpperCase())
  ).length;

  const navLinks = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/department-selection', label: 'Departments', icon: Building2 },
    { path: '/nearby-services', label: 'Map', icon: MapPin },
    { path: '/sos-status', label: 'SOS Status', icon: Navigation, badge: activeCount > 0 ? `${activeCount}` : null },
    { path: '/contacts', label: 'Contacts', icon: Phone },
    { path: '/profile', label: 'Profile', icon: User },
  ];

  const handleApplyAIRec = (rec) => {
    navigate(`/emergency-details?dept=${rec.primaryDepartment}`);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-[#F4DFE1] shadow-[0_4px_20px_rgba(233,111,117,0.06)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Brand Logo */}
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#E96F75] to-[#D94F59] flex items-center justify-center shadow-[0_6px_16px_rgba(217,79,89,0.28)] group-hover:scale-105 transition-transform">
                <ShieldAlert className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="text-lg font-black tracking-tight text-[#292929] block leading-tight">
                  Rescue <span className="text-[#D94F59]">AI</span>
                </span>
                <p className="text-[10px] text-[#929292] font-medium hidden sm:block">
                  One Touch • 13 Departments
                </p>
              </div>
            </Link>

            {/* Desktop Nav Links */}
            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-[#FCEBEC] text-[#D94F59]'
                        : 'text-[#929292] hover:text-[#292929] hover:bg-[#FFF8F8]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{link.label}</span>
                    {link.badge && (
                      <span className="text-[10px] font-black bg-[#D94F59] text-white px-1.5 rounded-full">
                        {link.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleAudio}
                className="p-2 rounded-2xl bg-[#FFF8F8] hover:bg-[#FCEBEC] text-[#292929] border border-[#F4DFE1] transition-all"
                title={audioMuted ? 'Unmute Alert Sound' : 'Mute Alert Sound'}
                aria-label={audioMuted ? 'Unmute Alert Sound' : 'Mute Alert Sound'}
              >
                {audioMuted ? (
                  <VolumeX className="w-4 h-4 text-[#D94F59]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-600" />
                )}
              </button>

              <NotificationCenter />

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#FFF8F8] hover:bg-[#FCEBEC] text-[#292929] border border-[#F4DFE1] text-xs font-bold transition-all"
                  title={`Signed in as ${firstName || 'User'} — Click to Log Out`}
                >
                  <LogOut className="w-3.5 h-3.5 text-[#D94F59]" />
                  <span>{firstName ? `${firstName} • Logout` : 'Logout'}</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#FFF8F8] hover:bg-[#FCEBEC] text-[#292929] border border-[#F4DFE1] text-xs font-bold transition-all"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#D94F59]" />
                  <span>Login</span>
                </Link>
              )}

              <Link
                to="/department-login"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-white hover:bg-[#FFF8F8] text-[#292929] border border-[#F4DFE1] text-xs font-bold transition-all"
              >
                <Building2 className="w-3.5 h-3.5 text-[#E96F75]" />
                <span>Staff</span>
              </Link>

              <Link
                to="/admin"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
                title="Open Administrator Panel"
              >
                <span>Admin</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate('/login');
                    return;
                  }
                  setQuickSOSOpen(true);
                }}
                className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] hover:opacity-95 text-white font-black text-xs shadow-[0_6px_18px_rgba(217,79,89,0.3)] flex items-center gap-1.5 active:scale-95 transition-all"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>SOS</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-[#292929]"
                aria-label="Toggle Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Compact Mobile Drawer for Extra Tools */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-[#F4DFE1] px-4 py-3 space-y-2 animate-fade-in">
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/department-selection"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-xs font-bold text-[#292929] text-center"
              >
                13 Departments
              </Link>
              <Link
                to="/sos-status"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-xs font-bold text-[#292929] text-center"
              >
                SOS Status {activeCount > 0 ? `(${activeCount})` : ''}
              </Link>
              <Link
                to="/history"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-xs font-bold text-[#292929] text-center"
              >
                Incident History
              </Link>
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="p-2.5 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-xs font-bold text-[#292929] text-center"
                >
                  Logout ({firstName || 'User'})
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2.5 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-xs font-bold text-[#292929] text-center"
                >
                  Login / Register
                </Link>
              )}
              <Link
                to="/department-login"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-2xl bg-[#FCEBEC] text-xs font-bold text-[#D94F59] text-center"
              >
                Staff Portal
              </Link>
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-2xl bg-slate-900 text-xs font-bold text-white text-center"
              >
                Admin Panel
              </Link>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setAiModalOpen(true);
              }}
              className="w-full py-2.5 rounded-2xl bg-[#FCEBEC] text-[#D94F59] font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Open AI Emergency Assistant</span>
            </button>
          </div>
        )}
      </header>

      <QuickSOSModal isOpen={quickSOSOpen} onClose={() => setQuickSOSOpen(false)} />
      <AIAssistantModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onApplyRecommendation={handleApplyAIRec}
      />
    </>
  );
};
