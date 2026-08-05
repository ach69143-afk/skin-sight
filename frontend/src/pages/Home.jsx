/**
 * Home — single scrollable page.
 * Sections: Hero → How It Works → Upload/Analysis workspace → Footer
 * After analysis completes, smooth-scrolls to #results-section.
 */
import { useState, useRef } from 'react'
import Header from '../components/Header'
import SiteFooter from '../components/SiteFooter'
import UploadZone from '../components/UploadZone'
import ResultPanel from '../components/ResultPanel'
import HeroChat from '../components/HeroChat'
import { predict } from '../api/predict'
import { useChat } from '../context/ChatContext'

export default function Home() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const { result, setResult, messages } = useChat()
  const [error, setError] = useState(null)
  const resultsSectionRef = useRef(null)

  const isExpanded = messages.length > 1

  const handleFileSelect = (selectedFile) => {
    setFile(selectedFile)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(URL.createObjectURL(selectedFile))
    setResult(null)
    setError(null)
  }

  const handleClear = () => {
    setFile(null)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setResult(null)
    setError(null)
  }

  const handleAnalyze = async () => {
    if (!file) return
    setIsLoading(true)
    setError(null)
    try {
      const data = await predict(file)
      setResult(data)
      setTimeout(() => {
        resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    } catch (err) {
      setError(err.message || 'An error occurred during analysis.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col min-h-screen" style={{ background: '#f9fafb' }}>
      <Header />

      {/* ════════════════════════════════════════════════════════════
          HERO — gradient background + decorative element
      ════════════════════════════════════════════════════════════ */}
      <section
        className="relative w-full overflow-hidden"
        style={{
          background:
            'linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 30%, #f8fffe 55%, #f9fafb 100%)',
          borderBottom: '1px solid #e5e7eb',
        }}
      >
        {/* Decorative blurred blobs */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute', top: '-80px', right: '-60px',
            width: '400px', height: '400px',
            background: 'radial-gradient(circle, #99f6e4 0%, transparent 70%)',
            opacity: 0.4, borderRadius: '50%', pointerEvents: 'none',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute', bottom: '-60px', left: '30%',
            width: '300px', height: '300px',
            background: 'radial-gradient(circle, #ccfbf1 0%, transparent 70%)',
            opacity: 0.35, borderRadius: '50%', pointerEvents: 'none',
          }}
        />

        <div className="relative max-w-5xl mx-auto px-6 pt-20 pb-20">
          <div className={`transition-all duration-500 ${isExpanded ? 'max-w-3xl mx-auto' : 'max-w-2xl'}`}>
            {!isExpanded && (
              <div className="animate-fade-in-up">
                {/* Version pill */}
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold
                                  text-teal-700 bg-white/80 border border-teal-200
                                  px-3 py-1 rounded-full mb-7 shadow-sm backdrop-blur-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
                  v1.0 · Research Prototype · Not a Medical Device
                </span>

                <h1
                  className="text-5xl font-bold leading-[1.12] mb-5"
                  style={{ letterSpacing: '-0.03em', color: '#1f2937' }}
                >
                  🩺 Skin Lesion Analysis
                  <br />
                  <span
                    style={{
                      background: 'linear-gradient(90deg, #0d9488 0%, #14b8a6 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                    }}
                  >
                    Powered by Explainable AI
                  </span>
                </h1>

                <p className="text-gray-500 text-base leading-relaxed mb-8 max-w-xl">
                  Upload a dermoscopic image and receive a{' '}
                  <strong className="text-gray-700">Binary Malignancy Classification</strong>,{' '}
                  <strong className="text-gray-700">Lesion Subtype Stratification</strong> across 7
                  HAM10000 categories, and a{' '}
                  <strong className="text-gray-700">Grad-CAM++ attention heatmap</strong> showing
                  exactly which regions of the image drove the model's decision.
                </p>

                {/* CTA row */}
                <div className="flex flex-wrap items-center gap-4">
                  <a
                    href="#analyse-section"
                    onClick={(e) => {
                      e.preventDefault()
                      document.getElementById('analyse-section')?.scrollIntoView({ behavior: 'smooth' })
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-teal-700
                               text-white font-semibold rounded-xl transition-all duration-150
                               shadow-md hover:shadow-lg"
                  >
                    Start Analysis ↓
                  </a>
                  <div className="flex flex-wrap gap-2">
                    <StatPill label="83.64%" sub="Binary Accuracy" color="teal" />
                    <StatPill label="73.61%" sub="7-Class Accuracy" color="gray" />
                    <StatPill label="HAM10000" sub="10,015 images" color="gray" />
                  </div>
                </div>
              </div>
            )}
            
            <HeroChat />
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════
          HOW IT WORKS — 3 step cards with icon bg + colored border
      ════════════════════════════════════════════════════════════ */}
      <section className="w-full bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-6 py-16">
          <SectionLabel text="How It Works" />
          <h2 className="text-2xl font-bold mb-10" style={{ color: '#1f2937', letterSpacing: '-0.02em' }}>
            From Image to Explainable Result
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                icon: '📸',
                iconBg: 'bg-teal-50 border-teal-200',
                borderTop: 'border-t-4 border-teal-500',
                title: 'Upload a Dermoscopic Image',
                desc: (
                  <>
                    Select or drag-and-drop a JPEG/PNG. Dermoscopy uses polarized light to reveal
                    sub-surface skin structures not visible to the naked eye — the standard imaging
                    modality for skin lesion assessment.{' '}
                    <em className="text-gray-400">Standard clinical photographs are also accepted.</em>
                  </>
                ),
              },
              {
                step: '02',
                icon: '🔬',
                iconBg: 'bg-blue-50 border-blue-200',
                borderTop: 'border-t-4 border-blue-400',
                title: 'Multi-Task AI Analysis',
                desc: (
                  <>
                    A <strong className="text-gray-700">ResNet-50</strong> backbone simultaneously runs
                    two prediction heads: a sigmoid binary head (benign vs. malignant) and a softmax
                    7-class head (HAM10000 subtype). Both predictions are independent — a lesion can
                    be classified as malignant while being assigned a specific subtype like Melanoma
                    or Basal Cell Carcinoma.
                  </>
                ),
              },
              {
                step: '03',
                icon: '📊',
                iconBg: 'bg-orange-50 border-orange-200',
                borderTop: 'border-t-4 border-orange-400',
                title: 'Grad-CAM++ Explainability',
                desc: (
                  <>
                    <strong className="text-gray-700">Gradient-weighted Class Activation Mapping</strong> traces
                    which spatial regions of the image most influenced the model's output. Red/yellow
                    areas contributed most; blue areas least. This lets you verify whether the model
                    focused on the lesion itself — or background skin.
                  </>
                ),
              },
            ].map(({ step, icon, iconBg, borderTop, title, desc }) => (
              <div
                key={step}
                className={`bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col gap-4 ${borderTop}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center text-2xl shrink-0 ${iconBg}`}
                  >
                    {icon}
                  </span>
                  <span className="text-xs font-bold text-gray-400 tracking-widest uppercase">
                    Step {step}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-gray-900">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════
          ANALYSE WORKSPACE — scroll target
      ════════════════════════════════════════════════════════════ */}
      <section
        id="analyse-section"
        className="w-full"
        style={{ background: 'linear-gradient(180deg, #f3f4f6 0%, #f9fafb 100%)' }}
      >
        <div className="max-w-5xl mx-auto px-6 py-16">
          <SectionLabel text="🩺 Analysis Workspace" />
          <h2 className="text-2xl font-bold mb-2" style={{ color: '#1f2937', letterSpacing: '-0.02em' }}>
            Upload & Analyse
          </h2>
          <p className="text-gray-500 text-sm mb-10 max-w-xl">
            Drop your image below and click <strong>Analyze →</strong>. Results will appear
            automatically — including classification confidence, subtype, and a full
            Grad-CAM++ heatmap report.
          </p>

          {/* Upload */}
          <div className="mb-8">
            <UploadZone
              file={file}
              previewUrl={previewUrl}
              isLoading={isLoading}
              error={error}
              onFileSelect={handleFileSelect}
              onClear={handleClear}
              onAnalyze={handleAnalyze}
            />
          </div>

          {/* Results */}
          <div ref={resultsSectionRef} id="results-section">
            <ResultPanel
              result={result}
              isLoading={isLoading}
              previewUrl={previewUrl}
            />
          </div>

          {/* Model info strip */}
          <div className="mt-10 bg-white border border-gray-100 rounded-xl px-6 py-5
                           shadow-sm flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <InfoCell icon="🏗️" label="Architecture" value="ResNet-50 (multi-task)" colorCls="bg-teal-50 border-teal-400" />
              <InfoCell icon="📂" label="Training data" value="HAM10000 dataset" colorCls="bg-blue-50 border-blue-400" />
              <InfoCell icon="🎯" label="Outputs" value="Binary + 7-class subtype" colorCls="bg-orange-50 border-orange-400" />
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  )
}

/* ── Small helpers ── */
function SectionLabel({ text }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="text-xs font-bold uppercase tracking-widest text-teal-600">{text}</span>
      <div className="flex-1 h-px bg-gray-200" />
    </div>
  )
}

function StatPill({ label, sub, color }) {
  const cls = color === 'teal'
    ? 'bg-teal-600 text-white'
    : 'bg-white/80 text-gray-700 border border-gray-200'
  return (
    <div className={`px-3 py-1.5 rounded-lg text-center ${cls} shadow-sm`}>
      <p className="text-sm font-bold leading-none">{label}</p>
      <p className="text-xs opacity-80 mt-0.5">{sub}</p>
    </div>
  )
}

function InfoCell({ icon, label, value, mono = false, colorCls = 'bg-gray-50 border-gray-300' }) {
  return (
    <div className={`p-3 rounded-lg border-l-4 ${colorCls}`}>
      <p className="text-xs text-gray-500 mb-1 flex items-center gap-1.5">
        <span className="text-sm">{icon}</span> {label}
      </p>
      <p className={`text-sm text-gray-800 font-semibold ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
  )
}
