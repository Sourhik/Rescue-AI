import React from 'react';
import * as Icons from 'lucide-react';

export const IconRenderer = ({ name, size = 20, color = 'currentColor', className = '' }) => {
  // Map any custom or fallback names
  const iconMap = {
    Shield: Icons.Shield,
    Flame: Icons.Flame,
    Ambulance: Icons.Ambulance || Icons.Truck,
    Hospital: Icons.Hospital || Icons.Cross,
    CloudLightning: Icons.CloudLightning,
    Zap: Icons.Zap,
    Fuel: Icons.Fuel || Icons.FlameKindling || Icons.AlertTriangle,
    TrafficCone: Icons.Cone || Icons.Car,
    UserRound: Icons.UserRound || Icons.UserCheck || Icons.ShieldAlert,
    Baby: Icons.Baby || Icons.HeartHandshake,
    Accessibility: Icons.Accessibility || Icons.HelpingHand,
    PawPrint: Icons.PawPrint || Icons.Heart,
    Users: Icons.Users
  };

  const Component = iconMap[name] || Icons[name] || Icons.AlertCircle;

  return <Component size={size} color={color} className={className} />;
};
