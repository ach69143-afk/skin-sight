import React from 'react';

export default function HowToUsePage() {
  return (
    <div className="max-w-3xl">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">How to Use Skin Sight</h1>
        <p className="text-gray-500">
          A step-by-step guide to using the clinical analysis platform.
        </p>
      </div>

      <div className="space-y-8">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex gap-6">
          <div className="w-12 h-12 rounded-full bg-[#eff6ff] text-[#164176] font-bold text-xl flex items-center justify-center shrink-0">
            1
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0b2540] mb-2">Upload an Image</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Navigate to the <strong className="text-gray-800">Upload Image</strong> page and select a dermoscopic or clinical image of the skin lesion. The system accepts standard JPEG and PNG formats.
            </p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex gap-6">
          <div className="w-12 h-12 rounded-full bg-[#eff6ff] text-[#164176] font-bold text-xl flex items-center justify-center shrink-0">
            2
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0b2540] mb-2">Review Analysis Results</h2>
            <p className="text-sm text-gray-600 leading-relaxed mb-3">
              Once processing is complete, you will be redirected to the <strong className="text-gray-800">Results</strong> page where you can review:
            </p>
            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
              <li>Binary classification (Benign vs Malignancy)</li>
              <li>Lesion subtype stratification (e.g. Melanoma, Melanocytic Nevus)</li>
              <li>Associated confidence scores and risk levels</li>
            </ul>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex gap-6">
          <div className="w-12 h-12 rounded-full bg-[#eff6ff] text-[#164176] font-bold text-xl flex items-center justify-center shrink-0">
            3
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0b2540] mb-2">Verify with Explainability</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              On the <strong className="text-gray-800">Explainability</strong> page, evaluate the AI attention heatmap to ensure the model focused on the clinical features of the lesion, rather than background artifacts.
            </p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex gap-6">
          <div className="w-12 h-12 rounded-full bg-[#eff6ff] text-[#164176] font-bold text-xl flex items-center justify-center shrink-0">
            4
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0b2540] mb-2">Generate Patient Report</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Navigate to the <strong className="text-gray-800">Download Report</strong> page to export a comprehensive PDF summarizing the patient details, visual analysis, and AI interpretation for record-keeping.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
