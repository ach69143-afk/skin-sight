/**
 * TestedResults — Validation Gallery
 *
 * Each card shows BOTH the original dermoscopic photo AND the Grad-CAM++
 * heatmap overlay side-by-side, using the new *_panel_original.png and
 * *_panel_overlay.png assets. A toggle lets the user switch between views.
 */
import { useState } from 'react'
import Header from '../components/Header'
import SiteFooter from '../components/SiteFooter'
import { ExpandableDef } from '../components/MedicalDef'

// ── Panel image imports ──────────────────────────────────────────────────────
import akiecOrig from '../assets/subtype_akiec_original.png'
import akiecOver from '../assets/subtype_akiec_overlay.png'
import bccOrig from '../assets/subtype_bcc_original.png'
import bccOver from '../assets/subtype_bcc_overlay.png'
import bklOrig from '../assets/subtype_bkl_original.png'
import bklOver from '../assets/subtype_bkl_overlay.png'
import dfOrig from '../assets/subtype_df_original.png'
import dfOver from '../assets/subtype_df_overlay.png'
import melOrig from '../assets/subtype_mel_original.png'
import melOver from '../assets/subtype_mel_overlay.png'
import nvOrig from '../assets/subtype_nv_original.png'
import nvOver from '../assets/subtype_nv_overlay.png'
import vascOrig from '../assets/subtype_vasc_original.png'
import vascOver from '../assets/subtype_vasc_overlay.png'

const GALLERY_ITEMS = [
  {
    original: akiecOrig, overlay: akiecOver,
    label: 'AKIEC',
    subtype: 'Actinic Keratosis / Intraepithelial Carcinoma',
    isMalignant: true,
  },
  {
    original: bccOrig, overlay: bccOver,
    label: 'BCC',
    subtype: 'Basal Cell Carcinoma',
    isMalignant: true,
  },
  {
    original: bklOrig, overlay: bklOver,
    label: 'BKL',
    subtype: 'Benign Keratosis-like Lesion',
    isMalignant: false,
  },
  {
    original: dfOrig, overlay: dfOver,
    label: 'DF',
    subtype: 'Dermatofibroma',
    isMalignant: false,
  },
  {
    original: melOrig, overlay: melOver,
    label: 'MEL',
    subtype: 'Melanoma',
    isMalignant: true,
  },
  {
    original: nvOrig, overlay: nvOver,
    label: 'NV',
    subtype: 'Melanocytic Nevus',
    isMalignant: false,
  },
  {
    original: vascOrig, overlay: vascOver,
    label: 'VASC',
    subtype: 'Vascular Lesion',
    isMalignant: false,
  },
]

export default function TestedResults() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header />

      <main className="flex-1">
        {/* ── Page hero ── */}
        <div
          className="w-full py-14"
          style={{
            background: 'linear-gradient(135deg, #f0fdfa 0%, #f9fafb 60%, #f3f4f6 100%)',
          }}
        >
          <div className="max-w-5xl mx-auto px-6">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700
                            bg-teal-50 border border-teal-100 px-2.5 py-1 rounded-full mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
              Validation Set · Not seen during training
            </div>
            <h1 className="text-4xl font-bold mb-3" style={{ color: '#1f2937', letterSpacing: '-0.02em' }}>
              📊 Validation Gallery
            </h1>
            <p className="text-gray-500 leading-relaxed max-w-2xl text-base">
              Seven real examples from the model's validation run — the images it judged but never
              trained on. Each card shows the{' '}
              <strong className="text-gray-700">original dermoscopic photograph</strong> alongside
              the{' '}
              <strong className="text-gray-700">Grad-CAM++ overlay</strong>. Warm colors (red/yellow)
              in the overlay show exactly which pixels drove the model's final decision, making it
              possible to see whether it looked at the lesion itself or background skin.
            </p>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-6 py-12">
          {/* Legend + stat bar */}
          <div className="flex flex-wrap items-center gap-6 mb-10 p-5 bg-white rounded-xl
                          border border-gray-100 shadow-sm">
            <div className="flex flex-wrap gap-4 flex-1">
              <Pill color="teal">4 Benign examples</Pill>
              <Pill color="red">3 Malignant examples</Pill>
              <Pill color="gray">Validation set · 7 not seen during training</Pill>
            </div>
            <div className="flex items-center gap-6 text-xs text-gray-500 shrink-0">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-teal-500 inline-block" />
                Benign (Non-Cancerous)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-red-500 inline-block" />
                Malignant (Cancerous)
              </span>
            </div>
          </div>

          {/* How to read section */}
          <div className="mb-10 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
                🔬 How to Read These Images
              </h2>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="flex gap-3">
                <span className="flex-shrink-0 w-9 h-9 rounded-lg bg-teal-50 border border-teal-100
                                  flex items-center justify-center text-base">📸</span>
                <div>
                  <p className="text-sm font-semibold text-gray-800 mb-1">Dermoscopic Image</p>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    The raw clinical photograph fed into the model. Dermoscopy uses polarized light and
                    a contact lens to see below the skin surface — structures invisible to the naked eye
                    become apparent.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="flex-shrink-0 w-9 h-9 rounded-lg bg-red-50 border border-red-100
                                  flex items-center justify-center text-base">🌡️</span>
                <div>
                  <p className="text-sm font-semibold text-gray-800 mb-1">Grad-CAM++ Overlay</p>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Gradient-weighted Class Activation Mapping highlights regions the model found
                    decisive. Red = highest activation, blue = lowest. A well-focused heatmap centered
                    on the lesion border indicates the model is looking at clinically meaningful features.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Gallery grid */}
          <div className="grid grid-cols-1 gap-8">
            {GALLERY_ITEMS.map((item, idx) => (
              <GalleryCard key={idx} {...item} />
            ))}
          </div>

          {/* Disclaimer */}
          <div className="mt-10 bg-amber-50 border border-amber-200 rounded-xl p-5">
            <p className="text-amber-800/90 text-sm leading-relaxed flex items-start gap-2">
              <span className="shrink-0">⚠️</span>
              <span>
                These examples are drawn from the validation set and are shown for transparency and
                educational purposes. Grad-CAM++ highlights are attention maps generated by
                backpropagation — they are not clinical annotations, and should not be used to
                diagnose or rule out any condition. Always consult a qualified dermatologist.
              </span>
            </p>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}

/* ── Gallery Card ─────────────────────────────────────────────────────────── */
function GalleryCard({ original, overlay, label, subtype, subtypeDef, isMalignant }) {
  const [view, setView] = useState('side-by-side') // 'side-by-side' | 'original' | 'overlay'

  const accentBorder = isMalignant ? 'card-border-malignant' : 'card-border-benign'
  const badgeCls = isMalignant
    ? 'bg-red-100 text-red-700 border-red-200'
    : 'bg-green-100 text-green-700 border-green-200'

  return (
    <div
      className={`bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden
                  hover:shadow-md transition-shadow duration-200 flex flex-col sm:flex-row ${accentBorder}`}
    >
      <div className="flex flex-col sm:w-[60%]">
        {/* ── Image panel ── */}
        <div className="relative bg-gray-900 flex-1">
          {view === 'side-by-side' ? (
          <div className="flex">
            <div className="flex-1 relative">
              <img
                src={original}
                alt={`${label} — dermoscopic image`}
                className="w-full object-cover"
                style={{ aspectRatio: '1 / 1' }}
              />
              <span className="absolute bottom-2 left-2 text-xs font-semibold bg-black/60 text-white
                               px-1.5 py-0.5 rounded backdrop-blur-sm">
                Dermoscopic Image
              </span>
            </div>
            <div className="flex-1 relative border-l border-gray-700">
              <img
                src={overlay}
                alt={`${label} — Grad-CAM++ overlay`}
                className="w-full object-cover"
                style={{ aspectRatio: '1 / 1' }}
              />
              <span className="absolute bottom-2 left-2 text-xs font-semibold bg-black/60 text-white
                               px-1.5 py-0.5 rounded backdrop-blur-sm">
                Grad-CAM++ Overlay
              </span>
            </div>
          </div>
        ) : (
          <div className="relative">
            <img
              src={view === 'original' ? original : overlay}
              alt={view === 'original' ? `${label} — dermoscopic image` : `${label} — Grad-CAM++ overlay`}
              className="w-full object-cover"
              style={{ aspectRatio: '1 / 1' }}
            />
            <span className="absolute bottom-2 left-2 text-xs font-semibold bg-black/60 text-white
                             px-1.5 py-0.5 rounded backdrop-blur-sm">
              {view === 'original' ? 'Dermoscopic Image' : 'Grad-CAM++ Overlay'}
            </span>
          </div>
        )}

        {/* Malignant/Benign badge — top right */}
        <span
          className={`absolute top-2 right-2 px-2 py-0.5 rounded text-xs font-bold border ${badgeCls}`}
        >
          {isMalignant ? 'Malignant' : 'Benign'}
        </span>
      </div>

          {/* ── View toggle ── */}
          <div className="flex border-t border-gray-100 bg-gray-50">
            {[
              { id: 'side-by-side', label: 'Side by side' },
              { id: 'original', label: 'Original' },
              { id: 'overlay', label: 'Heatmap' },
            ].map(({ id, label: btnLabel }) => (
              <button
                key={id}
                onClick={() => setView(id)}
                className={`flex-1 py-2 text-xs font-medium transition-colors border-r last:border-r-0 border-gray-100 ${
                  view === id
                    ? isMalignant
                      ? 'bg-red-50 text-red-700'
                      : 'bg-teal-50 text-teal-700'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                }`}
              >
                {btnLabel}
              </button>
            ))}
          </div>
        </div>

      {/* ── Caption ── */}
      <div className="p-6 sm:w-[40%] flex flex-col justify-center border-t sm:border-t-0 sm:border-l border-gray-100 bg-white">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
          {label} · Validation Run
        </p>
        <p className="text-sm font-semibold text-gray-900 mb-1.5">🧬 {subtype}</p>
        <ExpandableDef type="subtype" name={subtype} isMalignant={isMalignant} alwaysExpanded={true} />
      </div>
    </div>
  )
}

function Pill({ children, color = 'gray' }) {
  const cls = {
    teal: 'bg-teal-50 text-teal-700 border-teal-100',
    red:  'bg-red-50 text-red-700 border-red-100',
    gray: 'bg-gray-100 text-gray-600 border-gray-200',
  }[color]
  return (
    <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${cls}`}>
      {children}
    </span>
  )
}
