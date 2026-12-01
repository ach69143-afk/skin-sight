import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useChat } from '../context/ChatContext';

const BENIGN_DEFINITIONS = {
  "benign": "A non-cancerous skin growth that poses no threat to health. Most benign lesions are harmless and require no treatment beyond monitoring for any changes in appearance or symptoms.",
  "malignant": "A cancerous skin growth that requires immediate medical evaluation and treatment. Early detection and intervention significantly improve treatment outcomes. Professional dermatological assessment is essential for diagnosis and treatment planning."
};

const SUBTYPE_DEFINITIONS = {
  "akiec": "Actinic Keratosis or Intraepithelial Carcinoma — a rough, scaly patch caused by sun damage that can progress to skin cancer if untreated. Early treatment via cryotherapy or topical medication is highly effective and can prevent progression.",
  "bcc": "Basal Cell Carcinoma — the most common skin cancer that grows slowly and rarely spreads to other organs. While generally not life-threatening if caught early, it can damage surrounding tissue if ignored for years. Highly treatable via excision or Mohs surgery.",
  "bkl": "Benign Keratosis-like Lesion — a rough, waxy, non-cancerous skin growth often linked to aging. Despite sometimes appearing dark or raised, it carries no cancer risk and is removed only if irritated or for cosmetic reasons.",
  "df": "Dermatofibroma — a small, firm benign nodule that develops in the deeper skin layer, often at the site of a prior minor injury such as an insect bite. It is harmless and removal is cosmetic only.",
  "mel": "Melanoma — the most dangerous form of skin cancer, arising from pigment-producing cells. It can spread (metastasize) rapidly if untreated, but has >99% 5-year survival when caught before it spreads. Early detection is critical.",
  "nv": "Melanocytic Nevus — a common mole made of pigment-producing cells, virtually always harmless. Most people have 10-40 moles; they can be flat or raised and typically appear in childhood or adolescence.",
  "scc": "Squamous Cell Carcinoma — a common UV-linked skin cancer arising from epidermal squamous cells, often presenting as a firm red nodule or scaly/crusted sore. Early surgical excision is usually curative.",
  "vasc": "Vascular Lesion — a benign growth made of blood vessels, such as a birthmark or angioma. Usually red, purple, or blue in color; almost always benign unless rapidly growing or causing other symptoms."
};

export default function ResultsPage() {
  const { result } = useChat();
  const navigate = useNavigate();

  if (!result) {
    return (
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">Analysis Results</h1>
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

  const {
    binary_prediction,
    p_malignant,
    subtype_code,
    subtype_name,
    subtype_confidence,
    risk_level,
    recommendation,
  } = result;

  const isMalignant = binary_prediction === 'malignant';

  const getRiskColor = (level) => {
    switch (level) {
      case 'low': return 'bg-[#f0fdf4] text-[#16a34a] border-[#dcfce7]'; // safe-green
      case 'high': return 'bg-[#fef2f2] text-[#dc2626] border-[#fee2e2]'; // risk-red
      default: return 'bg-amber-50 text-amber-600 border-amber-200';
    }
  };

  const getCardBorder = (isMalig) => {
    return isMalig ? 'border-l-4 border-l-[#dc2626]' : 'border-l-4 border-l-[#16a34a]';
  };

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">Analysis Results</h1>
        <p className="text-gray-500">
          Review the AI-generated diagnostic classification and lesion subtype.
        </p>
      </div>

      <div className={`bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden ${getCardBorder(isMalignant)} mb-6`}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-[#0b2540]">Primary Diagnosis</h2>
            <span className={`px-3 py-1 rounded text-xs font-semibold border capitalize ${getRiskColor(risk_level)}`}>
              {risk_level} Risk
            </span>
          </div>

          <div className="mb-8">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Binary Malignancy Classification</p>
            <div className="mb-4">
              <span className={`inline-block px-3 py-1 rounded text-sm font-bold border mb-2 ${isMalignant ? 'bg-[#fef2f2] text-[#dc2626] border-[#fee2e2]' : 'bg-[#f0fdf4] text-[#16a34a] border-[#dcfce7]'}`}>
                {isMalignant ? 'Malignant (Cancerous)' : 'Benign (Non-Cancerous)'}
              </span>
              <p className="text-sm font-medium text-gray-600">
                This model estimates a {(p_malignant * 100).toFixed(1)}% probability of malignancy.
              </p>
            </div>
            {BENIGN_DEFINITIONS[binary_prediction] && (
              <div className="bg-gray-50 p-4 rounded text-sm text-gray-700 leading-relaxed text-left">
                {BENIGN_DEFINITIONS[binary_prediction]}
              </div>
            )}
          </div>

          <div className="bg-[#f7f8fa] rounded-lg p-5 border border-gray-200 mb-6">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-4">Lesion Subtype Stratification</p>
            
            <div className="space-y-4 mb-4">
              {result.top3_subtypes ? result.top3_subtypes.map((subtype, index) => (
                <div key={subtype.subtype_code} className={`flex justify-between items-end ${index === 0 ? 'border-b border-gray-200 pb-3' : ''}`}>
                  <div className="flex items-center gap-3">
                    <span className={`font-mono text-sm ${index === 0 ? 'text-[#0b2540] font-bold' : 'text-gray-400'}`}>#{index + 1}</span>
                    <p className={`text-[#0b2540] ${index === 0 ? 'text-lg font-semibold' : 'text-base'}`}>{subtype.subtype_name}</p>
                  </div>
                  <p className={`font-medium ${index === 0 ? 'text-sm text-gray-600' : 'text-xs text-gray-500'}`}>
                    {(subtype.subtype_confidence * 100).toFixed(1)}% confidence
                  </p>
                </div>
              )) : (
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-lg text-[#0b2540] font-semibold">{subtype_name}</p>
                  </div>
                  <p className="text-sm font-medium text-gray-600">
                    {(subtype_confidence * 100).toFixed(1)}% confidence
                  </p>
                </div>
              )}
            </div>
            {SUBTYPE_DEFINITIONS[subtype_code] && (
              <div className="bg-gray-50 p-4 rounded text-sm text-gray-700 leading-relaxed text-left">
                {SUBTYPE_DEFINITIONS[subtype_code]}
              </div>
            )}
          </div>

          <div className={`rounded-lg p-5 border ${isMalignant ? 'bg-[#fef2f2] border-[#fee2e2]' : 'bg-[#eff6ff] border-[#dbeafe]'}`}>
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Clinical Guidance</p>
            <p className="text-sm text-gray-700 leading-relaxed font-medium">{recommendation}</p>
          </div>
        </div>
      </div>
      
      <div className="flex justify-end">
         <button
          onClick={() => navigate('/explainability')}
          className="px-6 py-2.5 bg-[#0b2540] text-white rounded-lg text-sm font-medium hover:bg-[#10335c] transition-colors"
        >
          View Explainability →
        </button>
      </div>
    </div>
  );
}
