import { useState } from 'react'
import DetailedAnalysisModal from './DetailedAnalysisModal'

import { ExpandableDef } from './MedicalDef'

export default function ResultPanel({ result, isLoading, previewUrl }) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState(null)

  if (isLoading && !result) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl p-10 shadow-sm flex flex-col items-center justify-center min-h-48 animate-fade-slide-up">
        <span className="w-10 h-10 border-4 border-teal-100 border-t-teal-600 rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium text-gray-600">Analyzing dermoscopic image…</p>
        <p className="text-xs text-gray-400 mt-1">Running binary classification + subtype stratification</p>
      </div>
    )
  }

  if (!result) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl p-8 shadow-sm flex flex-col items-center justify-center min-h-48 text-center">
        <span className="text-3xl mb-3">📊</span>
        <h2 className="text-sm font-semibold text-gray-900 mb-2">Analysis Results</h2>
        <p className="text-sm text-gray-500 leading-relaxed max-w-md">
          Upload a dermoscopic image and click <strong>Analyze</strong> to see the binary malignancy
          classification, lesion subtype, and Grad-CAM++ heatmap.
        </p>
      </div>
    )
  }

  const {
    binary_prediction,
    p_malignant,
    subtype_name,
    subtype_confidence,
    risk_level,
    recommendation,
    gradcam_overlay_base64,
  } = result

  const isMalignant = binary_prediction === 'malignant'

  const riskColors = {
    low:        'bg-green-100 text-green-700 border-green-200',
    borderline: 'bg-amber-100 text-amber-700 border-amber-200',
    high:       'bg-red-100 text-red-700 border-red-200',
  }
  const riskBadgeColor = riskColors[risk_level] || 'bg-gray-100 text-gray-700'

  const handleDownloadReport = async () => {
    setIsDownloading(true)
    setDownloadError(null)
    try {
      const payload = {
        p_malignant: result.p_malignant,
        subtype: result.subtype_name || result.subtype_code || 'Unknown',
        subtype_confidence: result.subtype_confidence,
        risk_level: result.risk_level,
        image_base64: result.cleaned_image_base64 || '',
        gradcam_base64: result.gradcam_overlay_base64 || ''
      }

      const res = await fetch('http://localhost:8000/generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(errorData.detail || 'Failed to generate report')
      }

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'skinsight_report.pdf'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      setDownloadError(err.message)
    } finally {
      setIsDownloading(false)
    }
  }


  return (
    <>
      {/* Card with colored left-border accent */}
      <div
        className={`bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100 animate-fade-slide-up ${
          isMalignant ? 'card-border-malignant' : 'card-border-benign'
        }`}
      >
        <div className="p-6">

          {/* ── Header row ── */}
          <div className="flex items-center justify-between mb-5">
            <span className="text-xs font-semibold text-teal-600 tracking-widest uppercase">
              🩺 Analysis Results
            </span>
            <span
              className={`px-2 py-0.5 rounded text-xs font-semibold border capitalize ${
                isMalignant
                  ? 'bg-red-100 text-red-700 border-red-200'
                  : 'bg-green-100 text-green-700 border-green-200'
              }`}
            >
              {risk_level} Risk
            </span>
          </div>

          {/* ── Image + Key Metrics ── */}
          <div className="flex gap-5 mb-5">
            {/* Heatmap Thumbnail */}
            <div className="w-28 h-28 rounded-lg border border-gray-200 overflow-hidden shrink-0 bg-gray-100">
              <img
                src={`data:image/png;base64,${gradcam_overlay_base64}`}
                alt="Grad-CAM++ Heatmap"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Key Metrics */}
            <div className="flex-1 flex flex-col justify-center gap-3">
              {/* Binary classification */}
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">
                  Binary Malignancy Classification
                </p>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold border ${
                    isMalignant
                      ? 'bg-red-100 text-red-700 border-red-200'
                      : 'bg-green-100 text-green-700 border-green-200'
                  }`}
                >
                  {isMalignant ? 'Malignant (Cancerous)' : 'Benign (Non-Cancerous)'}
                </span>
                <ExpandableDef type="binary" isMalignant={isMalignant} />
                <p className="text-xs font-medium text-gray-600 mt-1">
                  {(p_malignant * 100).toFixed(1)}% malignancy probability
                </p>
              </div>
            </div>
          </div>

          {/* ── Lesion Subtype ── */}
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-100 mb-4">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">🧬 Lesion Subtype Stratification</p>
            <p className="text-sm text-gray-900 font-semibold">
              {subtype_name}{' '}
              <span className="text-gray-500 font-normal">
                ({(subtype_confidence * 100).toFixed(1)}% confidence)
              </span>
            </p>
            <ExpandableDef type="subtype" name={subtype_name} isMalignant={isMalignant} />
          </div>

          {/* ── Recommendation ── */}
          <div
            className={`rounded-lg p-4 border mb-5 ${
              isMalignant
                ? 'bg-red-50 border-red-100'
                : 'bg-teal-50/50 border-teal-100/60'
            }`}
          >
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">⚠️ Clinical Guidance</p>
            <p className="text-sm text-gray-700 leading-relaxed">{recommendation}</p>
          </div>

          {/* ── CTAs ── */}
          <div className="flex flex-col gap-2">
            <button
              onClick={() => setIsModalOpen(true)}
              className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold
                         text-sm rounded-lg transition-colors duration-150 shadow-sm"
            >
              View Full Detailed Analysis →
            </button>
            <button
              onClick={handleDownloadReport}
              disabled={isDownloading}
              className={`w-full py-2.5 font-semibold text-sm rounded-lg transition-colors duration-150 shadow-sm flex items-center justify-center gap-2 border ${
                isDownloading 
                  ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                  : 'bg-white hover:bg-gray-50 text-gray-700 border-gray-200'
              }`}
            >
              {isDownloading ? (
                <>
                  <span className="w-4 h-4 border-2 border-gray-300 border-t-gray-500 rounded-full animate-spin" />
                  Generating PDF...
                </>
              ) : (
                <>📄 Download Report</>
              )}
            </button>
            {downloadError && (
              <p className="text-xs text-red-600 text-center mt-1 bg-red-50 p-1.5 rounded">{downloadError}</p>
            )}
          </div>
        </div>
      </div>

      <DetailedAnalysisModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        result={result}
        originalImage={previewUrl}
      />
    </>
  )
}
