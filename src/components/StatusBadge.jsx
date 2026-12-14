import React from 'react';

export const StatusBadge = ({ status = 'SOS_RECEIVED', size = 'md' }) => {
  const normalized = (status || 'SOS_RECEIVED').toUpperCase();

  const configs = {
    SUBMITTED: {
      label: 'Submitted',
      bg: '#EFF6FF',
      color: '#1D4ED8',
      border: '#BFDBFE',
      dot: '#2563EB',
      pulse: false
    },
    RECEIVED: {
      label: 'Received',
      bg: '#FEE2E2',
      color: '#B91C1C',
      border: '#FCA5A5',
      dot: '#DC2626',
      pulse: true
    },
    ASSIGNED: {
      label: 'Assigned',
      bg: '#E0E7FF',
      color: '#3730A3',
      border: '#A5B4FC',
      dot: '#6366F1',
      pulse: false
    },
    RESPONDING: {
      label: 'Responding',
      bg: '#E0F2FE',
      color: '#0369A1',
      border: '#7DD3FC',
      dot: '#0284C7',
      pulse: true
    },
    REJECTED: {
      label: 'Rejected',
      bg: '#FEF2F2',
      color: '#991B1B',
      border: '#FECACA',
      dot: '#DC2626',
      pulse: false
    },
    SOS_RECEIVED: {
      label: 'SOS Received',
      bg: '#FEE2E2',
      color: '#B91C1C',
      border: '#FCA5A5',
      dot: '#DC2626',
      pulse: true
    },
    ACCEPTED: {
      label: 'Accepted',
      bg: '#FEF3C7',
      color: '#92400E',
      border: '#FCD34D',
      dot: '#F59E0B',
      pulse: false
    },
    ACKNOWLEDGED: {
      label: 'Acknowledged',
      bg: '#FEF3C7',
      color: '#92400E',
      border: '#FCD34D',
      dot: '#F59E0B',
      pulse: false
    },
    CANCELLED: {
      label: 'Cancelled',
      bg: '#FEE2E2',
      color: '#991B1B',
      border: '#FCA5A5',
      dot: '#DC2626',
      pulse: false
    },
    TEAM_ASSIGNED: {
      label: 'Team Assigned',
      bg: '#E0E7FF',
      color: '#3730A3',
      border: '#A5B4FC',
      dot: '#6366F1',
      pulse: false
    },
    DISPATCHED: {
      label: 'Dispatched',
      bg: '#DBEAFE',
      color: '#1E40AF',
      border: '#93C5FD',
      dot: '#2563EB',
      pulse: true
    },
    ON_THE_WAY: {
      label: 'On The Way',
      bg: '#E0F2FE',
      color: '#0369A1',
      border: '#7DD3FC',
      dot: '#0284C7',
      pulse: true
    },
    ARRIVED: {
      label: 'Arrived at Scene',
      bg: '#DCFCE7',
      color: '#15803D',
      border: '#86EFAC',
      dot: '#22C55E',
      pulse: false
    },
    RESOLVED: {
      label: 'Resolved',
      bg: '#F0FDF4',
      color: '#166534',
      border: '#BBF7D0',
      dot: '#16A34A',
      pulse: false
    },
    CLOSED: {
      label: 'Closed',
      bg: '#F1F5F9',
      color: '#475569',
      border: '#CBD5E1',
      dot: '#64748B',
      pulse: false
    },
    PENDING_COORDINATION: {
      label: 'Coordination Alerted',
      bg: '#FDF2F8',
      color: '#9D174D',
      border: '#FBCFE8',
      dot: '#DB2777',
      pulse: true
    }
  };

  const config = configs[normalized] || {
    label: normalized.replace(/_/g, ' '),
    bg: '#F1F5F9',
    color: '#334155',
    border: '#E2E8F0',
    dot: '#64748B',
    pulse: false
  };

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2'
  }[size] || 'text-xs px-2.5 py-1 gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-bold rounded-full border shadow-sm ${sizeClasses} transition-all`}
      style={{
        backgroundColor: config.bg,
        color: config.color,
        borderColor: config.border
      }}
    >
      <span
        className={`w-2 h-2 rounded-full ${config.pulse ? 'animate-pulse' : ''}`}
        style={{ backgroundColor: config.dot }}
      />
      <span>{config.label}</span>
    </span>
  );
};
