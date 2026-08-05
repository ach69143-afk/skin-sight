import { useState } from 'react'

import { ExpandableDef } from './MedicalDef'

/**
 * DetailedAnalysisModal
 *
 * Three-way image toggle:
 *   'original'     → client-side object URL (originalImage prop) — the raw uploaded file
 *   'preprocessed' → cleaned_image_base64 from API response (hair-removed version model sees)
 *   'heatmap'      → gradcam_overlay_base64 from API response (Grad-CAM++ attention map)
 */
export default function DetailedAnalysisModal({ isOpen, onClose, result, originalImage }) {
  // 'original' | 'preprocessed' | 'heatmap'
  const [imageView, setImageView] = useState('heatmap')

  if (!isOpen || !result) return null

  const {
    binary_prediction,
    p_malignant,
    subtype_name,
    subtype_confidence,
    risk_level,
    recommendation,
    gradcam_overlay_base64,
    cleaned_image_base64,
    disclaimer,
  } = result

  const isMalignant = binary_prediction === 'malignant'

  const riskColors = {
    low:        'text-green-700 bg-green-50 border-green-200',
    borderline: 'text-amber-700 bg-amber-50 border-amber-200',
    high:       'text-red-700 bg-red-50 border-red-200',
  }
  const riskBadgeColor = riskColors[risk_level] || 'bg-gray-100 text-gray-700'
  const riskBgClass = riskColors[risk_level]?.split(' ')[1] || 'bg-gray-50'
  const riskBorderClass = riskColors[risk_level]?.split(' ')[2] || 'border-gray-200'

  const probPercentage = (p_malignant * 100).toFixed(1)
  const subtypePercentage = (subtype_confidence * 100).toFixed(1)


  /* ── Resolve displayed image src ── */
  function getImageSrc() {
    if (imageView === 'original') {
      return originalImage || null
    }
    if (imageView === 'preprocessed') {
      return cleaned_image_base64 ? `data:image/png;base64,${cleaned_image_base64}` : null
    }
    // heatmap
    return gradcam_overlay_base64 ? `data:image/png;base64,${gradcam_overlay_base64}` : null
  }

  const VIEW_LABELS = {
    original:     'Dermoscopic Image (Original)',
    preprocessed: 'Preprocessed (Hair-Removed)',
    heatmap:      'Grad-CAM++ Attention Heatmap',
  }

  const imageSrc = getImageSrc()

  const toggleBtn = (view, label) => (
    <button
      onClick={() => setImageView(view)}
      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
        imageView === view
          ? 'bg-white shadow-sm text-teal-700 border border-gray-200'
          : 'text-gray-500 hover:text-gray-700'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-gray-900/60 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col relative animate-zoom-in">

        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">🩺 Detailed Analysis Report</h2>
            <p className="text-xs text-gray-400 mt-0.5">Skin Sight — AI-Assisted Dermoscopic Assessment</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1.5 rounded-md hover:bg-gray-100"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col lg:flex-row gap-8">

          {/* ── Left Column: Image Viewer ── */}
          <div className="lg:w-5/12 flex flex-col gap-4 shrink-0">
            {/* Image Display */}
            <div className="w-full aspect-square rounded-xl border border-gray-200 overflow-hidden bg-gray-100 relative">
              {imageSrc ? (
                <img
                  src={imageSrc}
                  alt={VIEW_LABELS[imageView]}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-center p-6">
                  <p className="text-xs text-gray-400">
                    {imageView === 'preprocessed'
                      ? 'Preprocessed image not returned by API'
                      : 'Image not available'}
                  </p>
                </div>
              )}
              {/* Label overlay */}
              <div className="absolute top-3 left-3 bg-white/90 backdrop-blur text-xs font-semibold px-2 py-1 rounded shadow-sm border border-gray-200 max-w-[70%] truncate">
                {VIEW_LABELS[imageView]}
              </div>
            </div>

            {/* 3-way toggle */}
            <div className="flex justify-center">
              <div className="inline-flex rounded-lg border border-gray-200 p-1 bg-gray-50 gap-0.5">
                {toggleBtn('original', 'Original')}
                {toggleBtn('preprocessed', 'Preprocessed')}
                {toggleBtn('heatmap', 'Heatmap')}
              </div>
            </div>

            {/* Contextual explainer */}
            <div className="bg-gray-50 rounded-lg p-3.5 border border-gray-100 text-xs text-gray-600 leading-relaxed">
              {imageView === 'original' && (
                <><span className="font-semibold text-gray-700">Original:</span> The raw dermoscopic image you uploaded, exactly as submitted.</>
              )}
              {imageView === 'preprocessed' && (
                <><span className="font-semibold text-gray-700">Preprocessed:</span> The hair-removed/cleaned version actually fed into the model. Preprocessing improves classification by reducing occlusion from hair.</>
              )}
              {imageView === 'heatmap' && (
                <><span className="font-semibold text-gray-700">Heatmap:</span> Warm colors (red/yellow) show the regions the model weighted most heavily when making its prediction — generated via Grad-CAM++ on the final convolutional layer.</>
              )}
            </div>
          </div>

          {/* ── Right Column: Metrics & Results ── */}
          <div className="lg:w-7/12 flex flex-col gap-5">

            {/* Binary Classification */}
            <section
              className={`rounded-xl border p-5 shadow-sm ${
                isMalignant ? 'card-border-malignant' : 'card-border-benign'
              } bg-white border-gray-200`}
            >
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                🩺 Binary Malignancy Classification
              </h3>

              <div className="flex items-center gap-3 mb-3">
                <span
                  className={`px-3 py-1 rounded-lg text-sm font-bold border ${
                    isMalignant
                      ? 'bg-red-100 text-red-700 border-red-200'
                      : 'bg-green-100 text-green-700 border-green-200'
                  }`}
                >
                  {isMalignant ? 'Malignant (Cancerous)' : 'Benign (Non-Cancerous)'}
                </span>
              </div>

              <ExpandableDef type="binary" isMalignant={isMalignant} alwaysExpanded={true} />

              <div className="mb-2 flex justify-between items-end">
                <span className="text-xs text-gray-500">Malignancy probability</span>
                <span className="text-xl font-semibold text-gray-900 tracking-tight">{probPercentage}%</span>
              </div>
              <div className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                <div
                  className={`h-full transition-all duration-1000 ease-out ${isMalignant ? 'bg-red-500' : 'bg-teal-500'}`}
                  style={{ width: `${probPercentage}%` }}
                />
              </div>
            </section>

            {/* Subtype Classification */}
            <section className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                🧬 Lesion Subtype Stratification
              </h3>

              <div className="bg-gray-50 p-3.5 rounded-lg border border-gray-100 mb-3">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Top Prediction</p>
                    <p className="text-base font-semibold text-gray-900">{subtype_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400 mb-0.5">Confidence</p>
                    <p className="text-base font-bold text-teal-600">{subtypePercentage}%</p>
                  </div>
                </div>
              </div>

              <ExpandableDef type="subtype" name={subtype_name} isMalignant={isMalignant} alwaysExpanded={true} />
            </section>

            {/* Risk Level & Recommendation */}
            <section className={`rounded-xl border p-5 shadow-sm ${riskBgClass} ${riskBorderClass}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider">⚠️ Clinical Guidance</h3>
                <span className={`px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wider bg-white/60 border ${riskBorderClass}`}>
                  {risk_level} Risk
                </span>
              </div>
              <p className="text-sm font-medium leading-relaxed">{recommendation}</p>
            </section>

          </div>
        </div>

        {/* Footer Disclaimer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/80 shrink-0">
          <p className="text-xs text-gray-500 text-center">
            {disclaimer || 'Prototype tool — not a substitute for professional medical advice. Always consult a qualified dermatologist.'}
          </p>
        </div>
      </div>
    </div>
  )
}
