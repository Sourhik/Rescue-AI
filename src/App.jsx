import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { UserLayout } from './layouts/UserLayout';
import { DepartmentLayout } from './layouts/DepartmentLayout';
import { ToastNotification } from './components/ToastNotification';

// Citizen User Pages
import { LandingPage } from './pages/LandingPage';
import { DepartmentSelection } from './pages/DepartmentSelection';
import { EmergencyDetails } from './pages/EmergencyDetails';
import { SOSConfirmation } from './pages/SOSConfirmation';
import { LiveTracking } from './pages/LiveTracking';
import { EmergencyHistory } from './pages/EmergencyHistory';
import { Profile } from './pages/Profile';
import { NearbyServices } from './pages/NearbyServices';
import { SOSScreen } from './pages/SOSScreen';
import { EmergencyContacts } from './pages/EmergencyContacts';
import { AuthPage } from './pages/AuthPage';
import { UserDashboard } from './pages/UserDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { ProtectedRoute } from './components/ProtectedRoute';

// Department Portal Pages
import { DepartmentLogin } from './pages/DepartmentLogin';
import { DepartmentDashboard } from './pages/DepartmentDashboard';
import { DepartmentSOSAlerts } from './pages/DepartmentSOSAlerts';
import { DepartmentActiveCases } from './pages/DepartmentActiveCases';
import { DepartmentResolvedCases } from './pages/DepartmentResolvedCases';
import { DepartmentTeams } from './pages/DepartmentTeams';
import { DepartmentMap } from './pages/DepartmentMap';
import { DepartmentSettings } from './pages/DepartmentSettings';

export function App() {
  return (
    <>
      <ToastNotification />
      <Routes>
        {/* Public Auth Entry Routes (Login required before entering website) */}
        <Route path="/login" element={<AuthPage defaultMode="login" />} />
        <Route path="/register" element={<AuthPage defaultMode="register" />} />
        <Route path="/department-login" element={<DepartmentLogin />} />

        {/* Protected Citizen & App Routes */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['user', 'admin', 'operator']} redirectTo="/login">
              <UserLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['user', 'admin']} redirectTo="/login">
                <UserDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']} redirectTo="/login">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/sos" element={<SOSScreen />} />
          <Route path="/department-selection" element={<DepartmentSelection />} />
          <Route path="/emergency-details" element={<EmergencyDetails />} />
          <Route path="/sos-confirmation" element={<SOSConfirmation />} />
          <Route path="/tracking" element={<LiveTracking />} />
          <Route path="/sos-status" element={<LiveTracking />} />
          <Route path="/nearby-services" element={<NearbyServices />} />
          <Route path="/map" element={<NearbyServices />} />
          <Route path="/contacts" element={<EmergencyContacts />} />
          <Route path="/history" element={<EmergencyHistory />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        {/* Department Portal Protected Console Routes */}
        <Route
          path="/department"
          element={
            <ProtectedRoute allowedRoles={['operator', 'admin']} redirectTo="/department-login">
              <DepartmentLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/department/dashboard" replace />} />
          <Route path="dashboard" element={<DepartmentDashboard />} />
          <Route path="sos-alerts" element={<DepartmentSOSAlerts />} />
          <Route path="active-cases" element={<DepartmentActiveCases />} />
          <Route path="resolved-cases" element={<DepartmentResolvedCases />} />
          <Route path="teams" element={<DepartmentTeams />} />
          <Route path="map" element={<DepartmentMap />} />
          <Route path="settings" element={<DepartmentSettings />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
