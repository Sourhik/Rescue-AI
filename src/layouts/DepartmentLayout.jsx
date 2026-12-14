import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { DepartmentSidebar } from '../components/DepartmentSidebar';
import { DepartmentNavbar } from '../components/DepartmentNavbar';
import { useEmergency } from '../context/EmergencyContext';

export const DepartmentLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { activeDepartment } = useEmergency();

  return (
    <div className="department-portal-layout min-h-screen bg-slate-100/80 flex flex-col lg:flex-row">
      {/* Sidebar with dynamic department branding */}
      <DepartmentSidebar
        deptId={activeDepartment}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <DepartmentNavbar
          deptId={activeDepartment}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
