import React from 'react';
import { useNavigate } from 'react-router-dom';
import { usePatient } from '../context/PatientContext';
import { useChat } from '../context/ChatContext';

export default function Home() {
  const { patient } = usePatient();
  const { result } = useChat(); // Assuming result is stored in ChatContext for now, or we can use another context. Let's stick with ChatContext for the result if it was used there.
  const navigate = useNavigate();

  return (
    <div className="max-w-4xl">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">Welcome, {patient?.patient_name}</h1>
        <p className="text-gray-500">
          Skin Sight Clinical Analysis Platform. Select an action from the sidebar to begin.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="text-4xl mb-4">📸</div>
          <h2 className="text-lg font-bold text-[#0b2540] mb-2">New Analysis</h2>
          <p className="text-sm text-gray-500 mb-6 h-10">
            Upload a new dermoscopic image for AI analysis and subtype classification.
          </p>
          <button
            onClick={() => navigate('/upload')}
            className="px-4 py-2 bg-[#0b2540] text-white rounded-lg text-sm font-medium hover:bg-[#10335c] transition-colors"
          >
            Go to Upload →
          </button>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="text-4xl mb-4">❓</div>
          <h2 className="text-lg font-bold text-[#0b2540] mb-2">How to Use</h2>
          <p className="text-sm text-gray-500 mb-6 h-10">
            Learn about the analysis workflow and how to interpret the results.
          </p>
          <button
            onClick={() => navigate('/how-to-use')}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
          >
            Read Guide →
          </button>
        </div>
      </div>

      {result && (
        <div>
          <h3 className="text-lg font-bold text-[#0b2540] mb-4">Recent Analysis Summary</h3>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Status: <span className="font-semibold text-gray-800">Completed</span></p>
              <p className="text-sm text-gray-500">Classification: <strong className={result.p_malignant >= 0.5 ? 'text-red-600' : 'text-green-600'}>{result.p_malignant >= 0.5 ? 'Malignant' : 'Benign'}</strong></p>
            </div>
            <button
              onClick={() => navigate('/results')}
              className="text-sm font-medium text-[#164176] hover:underline"
            >
              View Full Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
