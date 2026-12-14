import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';
import { filterNotificationsForUser } from '../utils/userEmergencyScope';

export const NotificationCenter = () => {
  const navigate = useNavigate();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useEmergency();
  const { authUser, role } = useAuth();
  const [open, setOpen] = useState(false);

  const scopedNotifications = filterNotificationsForUser(notifications, authUser, role);
  const readerId = authUser?.id || 'viewer';
  const unreadCount = scopedNotifications.filter((n) => !(n.readBy || []).includes(readerId)).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-2xl bg-[#FFF8F8] hover:bg-[#FCEBEC] text-[#292929] border border-[#F4DFE1] transition-all"
        title="Notifications"
        aria-label="Open notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D94F59] text-white text-[10px] font-black flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-[#F4DFE1] z-[9999] overflow-hidden animate-scale-up">
          <div className="px-4 py-3 border-b border-[#F4DFE1] flex items-center justify-between bg-[#FFF8F8]">
            <span className="text-xs font-black text-[#292929]">
              Notifications ({unreadCount} unread)
            </span>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-bold text-[#D94F59] hover:underline flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Read all
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-full hover:bg-[#FCEBEC] text-[#929292]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#F4DFE1]">
            {scopedNotifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#929292]">
                No notifications yet.
              </div>
            ) : (
              scopedNotifications.slice(0, 15).map((n) => {
                const isRead = (n.readBy || []).includes(readerId);
                return (
                  <div
                    key={n.notificationId || n._id}
                    onClick={() => {
                      if (!isRead) markNotificationRead(n.notificationId || n._id);
                      if (n.emergencyId) {
                        setOpen(false);
                        navigate(`/sos-status?id=${n.emergencyId}`);
                      }
                    }}
                    className={`p-3.5 text-left cursor-pointer transition-colors ${
                      isRead ? 'bg-white hover:bg-[#FFF8F8]' : 'bg-[#FCEBEC]/40 hover:bg-[#FCEBEC]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#292929]">{n.title}</span>
                      {!isRead && <span className="w-2 h-2 rounded-full bg-[#D94F59] shrink-0" />}
                    </div>
                    <p className="text-[11px] text-[#929292] mt-0.5 leading-snug">{n.message}</p>
                    <div className="text-[10px] font-mono text-[#929292] mt-1">
                      {new Date(n.createdAt).toLocaleTimeString()}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
