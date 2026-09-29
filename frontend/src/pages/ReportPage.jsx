import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChat } from '../context/ChatContext';
import { usePatient } from '../context/PatientContext';

export default function ReportPage() {
  const { result } = useChat();
  const { patient } = usePatient();
  const navigate = useNavigate();
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  if (!result) {
    return (
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">Download Report</h1>
        <p className="text-gray-500 mb-8">No active analysis found. Please upload an image first.</p>
        <button
          onClick={() => navigate('/upload')}
          className="px-4 py-2 bg-[#0b2540] text-white rounded-lg text-sm font-medium hover:bg-[#10335c] transition-colors"
        >
          Go to Upload →
        </button>
      </div>
    );
  }

  const handleDownload = async () => {
    setIsDownloading(true);
    setDownloadError(null);
    try {
      const payload = {
        patient_id: patient?.patient_id || 'Not provided',
        patient_name: patient?.patient_name || 'Not provided',
        age: patient?.age || 'Not provided',
        gender: patient?.gender || 'Not provided',
        date: patient?.date || 'Not provided',
        p_malignant: result.p_malignant,
        subtype: result.subtype_name || result.subtype_code || 'Unknown',
        subtype_confidence: result.subtype_confidence,
        risk_level: result.risk_level,
        top3_subtypes: result.top3_subtypes || [],
        original_image_base64: result.original_image_base64 || '',
        image_base64: result.cleaned_image_base64 || '',
        gradcam_base64: result.gradcam_overlay_base64 || ''
      };

      const res = await fetch('http://localhost:8000/generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Failed to generate report');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `skinsight_report_${patient?.patient_id || 'guest'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(err.message);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">Download Report</h1>
        <p className="text-gray-500">
          Generate a comprehensive PDF report containing patient information, analysis results, and visual explainability.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <h2 className="text-lg font-bold text-[#0b2540] mb-4">Report Preview</h2>
        
        <div className="bg-[#f7f8fa] border border-gray-200 rounded-lg p-5 mb-8">
          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-gray-500 mb-1">Patient Name</p>
              <p className="font-semibold text-gray-900">{patient?.patient_name || 'Not provided'}</p>
            </div>
            <div>
              <p className="text-gray-500 mb-1">Patient ID</p>
              <p className="font-semibold text-gray-900">{patient?.patient_id || 'Not provided'}</p>
            </div>
            <div>
              <p className="text-gray-500 mb-1">Date</p>
              <p className="font-semibold text-gray-900">{patient?.date || 'Not provided'}</p>
            </div>
            <div>
              <p className="text-gray-500 mb-1">Diagnosis</p>
              <p className="font-semibold text-gray-900 capitalize">{result.risk_level} Risk - {result.subtype_name}</p>
            </div>
          </div>
        </div>

        {downloadError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            <strong>Error:</strong> {downloadError}
          </div>
        )}

        <button
          onClick={handleDownload}
          disabled={isDownloading}
          className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#0b2540] hover:bg-[#10335c] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#164176] transition-colors disabled:opacity-50"
        >
          {isDownloading ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Generating PDF...
            </>
          ) : (
            '📄 Download PDF Report'
          )}
        </button>
      </div>
    </div>
  );
}
