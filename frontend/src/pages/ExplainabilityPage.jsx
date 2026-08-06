import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useChat } from '../context/ChatContext';

export default function ExplainabilityPage() {
  const { result } = useChat();
  const navigate = useNavigate();

  if (!result) {
    return (
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">Explainability</h1>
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

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">Visual Explainability</h1>
        <p className="text-gray-500">
          Understand how the AI arrived at its conclusion by visualizing the regions of the image that most influenced the prediction.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h2 className="text-sm font-bold text-[#0b2540] mb-3 text-center uppercase tracking-wide">1. Original Image</h2>
            <div className="rounded-xl border border-gray-200 overflow-hidden bg-gray-50">
              <img
                src={result.original_image_url || `data:image/png;base64,${result.cleaned_image_base64}`}
                alt="Original Uploaded Lesion"
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
          
          <div>
            <h2 className="text-sm font-bold text-[#0b2540] mb-3 text-center uppercase tracking-wide">2. Preprocessed</h2>
            <div className="rounded-xl border border-gray-200 overflow-hidden bg-gray-50">
              <img
                src={`data:image/png;base64,${result.cleaned_image_base64}`}
                alt="Preprocessed Lesion"
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
          
          <div>
            <h2 className="text-sm font-bold text-[#0b2540] mb-3 text-center uppercase tracking-wide">3. Overlay</h2>
            <div className="rounded-xl border border-gray-200 overflow-hidden bg-gray-50 relative">
              <img
                src={`data:image/png;base64,${result.gradcam_overlay_base64}`}
                alt="Heatmap Overlay"
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
        </div>
        
        <div className="mt-10 bg-[#f7f8fa] rounded-lg p-6 border border-gray-200">
          <h3 className="text-base font-bold text-[#0b2540] mb-3">How to read this heatmap</h3>
          <p className="text-sm text-gray-700 leading-relaxed mb-4">
            The heatmap colors indicate which parts of the image were most important for the AI's diagnosis.
          </p>
          <ul className="text-sm text-gray-600 space-y-2">
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-500"></span>
              <strong>Red / Yellow areas:</strong> High importance. The AI focused heavily on these regions.
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500"></span>
              <strong>Blue / Cool areas:</strong> Low importance. The AI mostly ignored these regions.
            </li>
          </ul>
          <p className="text-sm text-gray-700 leading-relaxed mt-4">
            Ideally, the "hot" (red/yellow) areas should overlap with the lesion itself. If the AI is looking at background skin, hair, or rulers, the prediction may be unreliable.
          </p>
        </div>
      </div>
      
      <div className="flex justify-between">
        <button
          onClick={() => navigate('/results')}
          className="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          ← Back to Results
        </button>
        <button
          onClick={() => navigate('/chat')}
          className="px-6 py-2.5 bg-[#0b2540] text-white rounded-lg text-sm font-medium hover:bg-[#10335c] transition-colors"
        >
          Ask Chatbot →
        </button>
      </div>
    </div>
  );
}
