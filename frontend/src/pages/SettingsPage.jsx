import React from 'react';
import { useNavigate } from 'react-router-dom';
import { usePatient } from '../context/PatientContext';
import { useChat } from '../context/ChatContext';

export default function SettingsPage() {
  const { patient, clearPatient } = usePatient();
  const { setResult } = useChat(); // clear results on sign out
  const navigate = useNavigate();

  const handleSignOut = () => {
    clearPatient();
    setResult(null);
    navigate('/');
  };

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">Settings</h1>
        <p className="text-gray-500">
          Manage your session and application preferences.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-8">
        <h2 className="text-lg font-bold text-[#0b2540] mb-6 border-b border-gray-100 pb-2">Active Session</h2>
        
        {patient && (
          <div className="grid grid-cols-2 gap-6 text-sm mb-8">
            <div>
              <p className="text-gray-500 mb-1">Current Patient</p>
              <p className="font-semibold text-gray-900">{patient.patient_name}</p>
            </div>
            <div>
              <p className="text-gray-500 mb-1">Patient ID</p>
              <p className="font-semibold text-gray-900">{patient.patient_id}</p>
            </div>
          </div>
        )}

        <div className="border-t border-gray-100 pt-6">
          <p className="text-sm text-gray-600 mb-4">
            Ending your session will clear all patient data and analysis results from the current browser tab.
          </p>
          <button
            onClick={handleSignOut}
            className="px-6 py-2 border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors"
          >
            End Session & Sign Out
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
         <h2 className="text-lg font-bold text-[#0b2540] mb-6 border-b border-gray-100 pb-2">About Skin Sight</h2>
         <p className="text-sm text-gray-600 leading-relaxed mb-2">
           Skin Sight is a research prototype built to demonstrate explainable AI for dermoscopic lesion analysis. 
         </p>
         <p className="text-sm text-gray-600 leading-relaxed">
           <strong>Version:</strong> 1.0.0
         </p>
      </div>
    </div>
  );
}
