import React, { useState } from 'react';

import akiec_orig from '../assets/subtype_akiec_original.png';
import akiec_over from '../assets/subtype_akiec_overlay.png';
import bcc_orig from '../assets/subtype_bcc_original.png';
import bcc_over from '../assets/subtype_bcc_overlay.png';
import bkl_orig from '../assets/subtype_bkl_original.png';
import bkl_over from '../assets/subtype_bkl_overlay.png';
import df_orig from '../assets/subtype_df_original.png';
import df_over from '../assets/subtype_df_overlay.png';
import mel_orig from '../assets/subtype_mel_original.png';
import mel_over from '../assets/subtype_mel_overlay.png';
import nv_orig from '../assets/subtype_nv_original.png';
import nv_over from '../assets/subtype_nv_overlay.png';
import vasc_orig from '../assets/subtype_vasc_original.png';
import vasc_over from '../assets/subtype_vasc_overlay.png';

const TEST_CASES = [
  {
    id: 'akiec',
    badge: 'Malignant (Precancerous)',
    name: 'Actinic Keratosis / Intraepithelial Carcinoma',
    definition: 'Actinic Keratosis or Intraepithelial Carcinoma — a rough, scaly patch caused by sun damage that can progress to skin cancer if untreated. Early treatment via cryotherapy or topical medication is highly effective and can prevent progression.',
    orig_img: akiec_orig,
    over_img: akiec_over,
    isMalignant: true
  },
  {
    id: 'bcc',
    badge: 'Malignant (Cancerous)',
    name: 'Basal Cell Carcinoma',
    definition: 'Basal Cell Carcinoma — the most common skin cancer that grows slowly and rarely spreads to other organs. While generally not life-threatening if caught early, it can damage surrounding tissue if ignored for years. Highly treatable via excision or Mohs surgery.',
    orig_img: bcc_orig,
    over_img: bcc_over,
    isMalignant: true
  },
  {
    id: 'bkl',
    badge: 'Benign (Non-Cancerous)',
    name: 'Benign Keratosis-like Lesion',
    definition: 'Benign Keratosis-like Lesion — a rough, waxy, non-cancerous skin growth often linked to aging. Despite sometimes appearing dark or raised, it carries no cancer risk and is removed only if irritated or for cosmetic reasons.',
    orig_img: bkl_orig,
    over_img: bkl_over,
    isMalignant: false
  },
  {
    id: 'df',
    badge: 'Benign (Non-Cancerous)',
    name: 'Dermatofibroma',
    definition: 'Dermatofibroma — a small, firm benign nodule that develops in the deeper skin layer, often at the site of a prior minor injury such as an insect bite. It is harmless and removal is cosmetic only.',
    orig_img: df_orig,
    over_img: df_over,
    isMalignant: false
  },
  {
    id: 'mel',
    badge: 'Malignant (Cancerous)',
    name: 'Melanoma',
    definition: 'Melanoma — the most dangerous form of skin cancer, arising from pigment-producing cells. It can spread (metastasize) rapidly if untreated, but has >99% 5-year survival when caught before it spreads. Early detection is critical.',
    orig_img: mel_orig,
    over_img: mel_over,
    isMalignant: true
  },
  {
    id: 'nv',
    badge: 'Benign (Non-Cancerous)',
    name: 'Melanocytic Nevus',
    definition: 'Melanocytic Nevus — a common mole made of pigment-producing cells, virtually always harmless. Most people have 10-40 moles; they can be flat or raised and typically appear in childhood or adolescence.',
    orig_img: nv_orig,
    over_img: nv_over,
    isMalignant: false
  },
  {
    id: 'vasc',
    badge: 'Benign (Non-Cancerous)',
    name: 'Vascular Lesion',
    definition: 'Vascular Lesion — a benign growth made of blood vessels, such as a birthmark or angioma. Usually red, purple, or blue in color; almost always benign unless rapidly growing or causing other symptoms.',
    orig_img: vasc_orig,
    over_img: vasc_over,
    isMalignant: false
  }
];

function ResultCard({ caseData }) {
  const [expanded, setExpanded] = useState(false);
  const borderColor = caseData.isMalignant ? 'border-l-[#dc2626]' : 'border-l-[#4db6ac]';
  const badgeColor = caseData.isMalignant ? 'bg-[#dc2626] text-white' : 'bg-[#4db6ac] text-white';

  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-200 border-l-4 ${borderColor} overflow-hidden flex flex-col`}>
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-start justify-between mb-2">
          <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded ${badgeColor}`}>
            {caseData.badge}
          </span>
        </div>
        <h3 className="text-lg font-bold text-[#0b2540]">{caseData.name}</h3>
      </div>
      
      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <p className="text-xs font-semibold text-gray-500 mb-2 text-center uppercase tracking-wide">Dermoscopic Image</p>
          <div className="rounded-lg overflow-hidden border border-gray-200 bg-gray-50 aspect-square flex items-center justify-center">
            <img src={caseData.orig_img} alt="Original" className="w-full h-full object-cover" />
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold text-gray-500 mb-2 text-center uppercase tracking-wide">AI Attention Heatmap</p>
          <div className="rounded-lg overflow-hidden border border-gray-200 bg-gray-50 aspect-square flex items-center justify-center">
            <img src={caseData.over_img} alt="Heatmap Overlay" className="w-full h-full object-cover" />
          </div>
        </div>
      </div>

      <div className="mt-auto border-t border-gray-100">
        <button 
          onClick={() => setExpanded(!expanded)}
          className="w-full px-4 py-3 text-sm font-medium text-left text-gray-700 hover:bg-gray-50 flex justify-between items-center transition-colors"
        >
          <span>Learn more</span>
          <span className="text-gray-400">{expanded ? '▲' : '▼'}</span>
        </button>
        {expanded && (
          <div className="p-4 bg-gray-50 border-t border-gray-100">
            <p className="text-sm text-gray-700 leading-relaxed">
              {caseData.definition}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TestedResultsPage() {
  return (
    <div className="max-w-7xl mx-auto pb-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">Tested Results</h1>
        <p className="text-gray-500 max-w-3xl">
          Real validation examples from the model's training dataset. Each case shows 
          the dermoscopic image, AI attention heatmap (Grad-CAM), and the true subtype classification.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {TEST_CASES.map(caseData => (
          <ResultCard key={caseData.id} caseData={caseData} />
        ))}
      </div>
    </div>
  );
}
