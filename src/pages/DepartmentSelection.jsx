import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldAlert, Search, ArrowRight } from 'lucide-react';
import { DEPARTMENTS } from '../data/departments';
import { DepartmentCard } from '../components/DepartmentCard';
import { useEmergency } from '../context/EmergencyContext';

export const DepartmentSelection = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isSOSParam = searchParams.get('mode') === 'sos';
  const [isSOS, setIsSOS] = useState(isSOSParam);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState(null);
  const { emergencies } = useEmergency();

  const filtered = DEPARTMENTS.filter(
    (d) =>
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.tagline.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.emergencyTypes.some((t) => t.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSelect = (dept) => {
    setSelectedDept(dept);
    navigate(`/emergency-details?dept=${dept.id}&sos=${isSOS ? 'true' : 'false'}`);
  };

  return (
    <main className="department-selection-page min-h-screen bg-[#fff7f7] text-[#1f2937]">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 sm:px-6 lg:px-8">
        <section aria-labelledby="department-heading" className="flex-1 pb-10 pt-6 sm:pt-10">
          {/* Clean SOS.zip-inspired Header */}
          <div className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-red-700">
                Select a department
              </div>
              <h1
                id="department-heading"
                className="text-3xl font-bold tracking-tight text-[#111827] sm:text-4xl"
              >
                Select Emergency Department
              </h1>
              <p className="mt-2 text-base leading-7 text-[#4b5563]">
                Choose one department to start your request. You can add extra departments on the next step.
              </p>
            </div>

            {/* Priority Switch + Search */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="inline-flex items-center rounded-2xl border border-[#f3d5d5] bg-white p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setIsSOS(false)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                    !isSOS ? 'bg-slate-900 text-white' : 'text-[#6b7280] hover:text-[#111827]'
                  }`}
                >
                  Standard Help
                </button>
                <button
                  type="button"
                  onClick={() => setIsSOS(true)}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                    isSOS ? 'bg-[#ef4444] text-white' : 'text-[#6b7280] hover:text-[#111827]'
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Critical SOS</span>
                </button>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[#6b7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search fire, police, medical..."
                  className="w-full rounded-2xl border border-[#f3d5d5] bg-white pl-10 pr-4 py-2.5 text-xs font-semibold text-[#111827] placeholder:text-[#6b7280] focus:border-red-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 14-Card Clean Rounded Grid from SOS.zip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {filtered.map((dept) => {
              const activeCount = emergencies.filter(
                (e) =>
                  e.status !== 'RESOLVED' &&
                  e.status !== 'CLOSED' &&
                  e.status !== 'CANCELLED' &&
                  (e.primaryDepartment?.toLowerCase() === dept.id.toLowerCase() ||
                    (Array.isArray(e.additionalDepartments) &&
                      e.additionalDepartments.map((d) => d.toLowerCase()).includes(dept.id.toLowerCase())))
              ).length;

              return (
                <DepartmentCard
                  key={dept.id}
                  department={dept}
                  activeCount={activeCount}
                  isSelected={selectedDept?.id === dept.id}
                  onSelect={handleSelect}
                />
              );
            })}
          </div>
        </section>

        {/* Helper Footer */}
        <footer className="mt-6 rounded-2xl border border-red-100 bg-white px-4 py-3.5 shadow-xs">
          <div className="mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p aria-live="polite" className="text-xs sm:text-sm font-medium text-[#374151]">
              {selectedDept
                ? `Opening ${selectedDept.name} emergency form…`
                : 'Tap any department card above to start an emergency report.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/sos')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 shrink-0"
            >
              <span>Or Hold SOS</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </footer>
      </div>
    </main>
  );
};
