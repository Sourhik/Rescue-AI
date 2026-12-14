import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { BottomNav } from '../components/BottomNav';

export const UserLayout = () => {
  return (
    <div className="citizen-user-layout min-h-screen flex flex-col bg-[#FFF8F8] text-[#292929] font-sans">
      <Navbar />

      <main className="flex-1 pb-24 md:pb-8">
        <Outlet />
      </main>

      <BottomNav />
    </div>
  );
};
