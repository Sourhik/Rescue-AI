import React from 'react';
import { AlertCircle, ShieldAlert } from 'lucide-react';

export const SOSButton = ({ onClick, size = 'lg', label = 'SEND SOS', className = '', subtext = 'Emergency High Priority' }) => {
  if (size === 'sm') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`relative inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs shadow-md shadow-red-600/30 active:scale-95 transition-all ${className}`}
      >
        <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
        <ShieldAlert className="w-4 h-4" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`sos-btn-pulse group relative flex flex-col items-center justify-center rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-red-600 via-red-600 to-rose-700 text-white shadow-2xl shadow-red-600/40 hover:shadow-red-600/60 active:scale-95 transition-all duration-300 border-4 border-red-300/40 cursor-pointer overflow-hidden ${className}`}
    >
      {/* Background pulsating rings */}
      <span className="absolute inset-0 rounded-3xl bg-red-500 opacity-20 animate-ping duration-1000"></span>
      <span className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-red-500 to-rose-500 opacity-30 blur-md group-hover:opacity-60 transition duration-300"></span>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center mb-3 shadow-inner group-hover:scale-110 transition-transform">
          <ShieldAlert className="w-10 h-10 sm:w-12 sm:h-12 text-white animate-pulse" />
        </div>

        <div className="text-2xl sm:text-3xl font-black tracking-wider uppercase text-white drop-shadow-sm flex items-center gap-2">
          <span>🔴</span> {label}
        </div>

        <p className="text-xs sm:text-sm font-semibold text-red-100 mt-1 max-w-[240px]">
          {subtext}
        </p>
      </div>
    </button>
  );
};
