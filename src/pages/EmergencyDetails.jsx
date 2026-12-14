import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { EmergencyWizard } from '../components/EmergencyWizard';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Loader2, AlertTriangle } from 'lucide-react';

export const EmergencyDetails = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const deptId = searchParams.get('dept') || 'fire';
  const { createEmergency, addToast } = useEmergency();
  const { isAuthenticated, token } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleSubmit = async (formData) => {
    if (!isAuthenticated || !token) {
      addToast({
        title: 'Login Required',
        message: 'Please login or register before sending an SOS.',
        type: 'warning',
      });
      navigate('/login');
      return;
    }
    setIsSubmitting(true);
    setSubmitError('');

    try {
      const created = await createEmergency(formData);
      setIsSubmitting(false);
      const emergencyId = created.emergencyId || created._id;
      if (created.priority === 'SOS') {
        navigate(`/sos-confirmation?id=${emergencyId}`);
      } else {
        navigate(`/sos-status?id=${emergencyId}`);
      }
    } catch (err) {
      setIsSubmitting(false);
      setSubmitError(err.message || 'Failed to submit emergency request.');
      addToast({
        title: 'Submission Error',
        message: err.message || 'Could not communicate with emergency backend.',
        type: 'error',
      });
    }
  };

  return (
    <div className="emergency-details-page bg-[#FFF8F8] min-h-screen py-6 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto mb-5">
        <button
          type="button"
          onClick={() => navigate('/department-selection')}
          className="inline-flex items-center gap-2 text-xs font-bold text-[#292929] hover:text-[#D94F59] bg-white px-4 py-2 rounded-2xl border border-[#F4DFE1] shadow-xs transition-all active:scale-95"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Departments</span>
        </button>
      </div>

      {submitError && (
        <div className="max-w-4xl mx-auto mb-4 bg-red-50 border border-red-200 text-red-800 p-4 rounded-2xl text-xs flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
          <div>
            <div className="font-bold">Emergency Transmission Notice</div>
            <div>{submitError}</div>
          </div>
        </div>
      )}

      <EmergencyWizard
        initialDeptId={deptId}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        onCancel={() => navigate('/department-selection')}
      />
    </div>
  );
};
