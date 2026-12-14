import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, ShieldAlert, MapPin, Phone, User } from 'lucide-react';

export const BottomNav = () => {
  const location = useLocation();

  const items = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/nearby-services', label: 'Map', icon: MapPin, aliases: ['/map'] },
    { path: '/sos', label: 'SOS', icon: ShieldAlert, isCenter: true },
    { path: '/contacts', label: 'Contacts', icon: Phone },
    { path: '/profile', label: 'Profile', icon: User },
  ];

  const isRouteActive = (item) => {
    if (location.pathname === item.path) return true;
    if (item.aliases && item.aliases.includes(location.pathname)) return true;
    return false;
  };

  return (
    <nav
      aria-label="Primary Bottom Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 pointer-events-none pb-2 sm:pb-4 px-3 flex justify-center"
    >
      <div className="pointer-events-auto w-full max-w-lg bg-white/95 backdrop-blur-xl border border-[#F4DFE1] rounded-[28px] shadow-[0_12px_40px_rgba(217,79,89,0.16)] px-3 py-2 flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item);

          if (item.isCenter) {
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-label="SOS Emergency Screen"
                className="relative -mt-6 flex flex-col items-center group"
              >
                <span
                  className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 border-4 border-[#FFF8F8] ${
                    active
                      ? 'bg-[#D94F59] scale-105 shadow-[0_8px_24px_rgba(217,79,89,0.45)]'
                      : 'bg-gradient-to-br from-[#E96F75] to-[#D94F59] hover:scale-105 shadow-[0_8px_20px_rgba(233,111,117,0.4)]'
                  }`}
                >
                  <Icon className="w-6 h-6 text-white" />
                </span>
                <span
                  className={`text-[10px] font-extrabold mt-0.5 tracking-tight ${
                    active ? 'text-[#D94F59]' : 'text-[#929292]'
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all duration-200 ${
                active
                  ? 'text-[#D94F59] bg-[#FCEBEC]/80'
                  : 'text-[#929292] hover:text-[#292929] hover:bg-[#FFF8F8]'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 transition-transform ${active ? 'scale-110' : ''}`} />
              <span className="text-[10px] font-bold tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
