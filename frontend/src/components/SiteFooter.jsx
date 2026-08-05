/**
 * SiteFooter — shared rich footer used across all pages.
 * Sections: About, Quick Links, Tech Stack.
 */
import { Link } from 'react-router-dom'

export default function SiteFooter() {
  return (
    <footer className="border-t-2 border-teal-100 bg-slate-50">
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 mb-10">

          {/* About */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-teal-600 text-base">🩺</span>
              <span className="font-semibold text-gray-900">
                Skin<span className="text-teal-600">Sight</span>
              </span>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed mb-3">
              An explainable-AI research prototype for dermoscopic lesion analysis. Built to
              demonstrate multi-task deep learning and Grad-CAM++ interpretability — not a medical
              device.
            </p>
            <p className="text-xs text-gray-400 italic">
              ⚠️ Not a substitute for professional medical advice. Always consult a qualified
              dermatologist.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2">
              {[
                { to: '/', label: 'Home' },
                { to: '/#analyse-section', label: 'Analyse' },
                { to: '/model-info', label: 'Model Details' },
                { to: '/tested-results', label: 'Tested Results' },
                { to: '/docs', label: 'API Docs ↗', external: true },
              ].map(({ to, label, external }) =>
                external ? (
                  <li key={label}>
                    <a
                      href="http://localhost:8000/docs"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-gray-500 hover:text-teal-600 transition-colors"
                    >
                      {label}
                    </a>
                  </li>
                ) : (
                  <li key={label}>
                    <Link
                      to={to}
                      className="text-sm text-gray-500 hover:text-teal-600 transition-colors"
                    >
                      {label}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* Tech Stack */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-4">
              Tech Stack
            </h4>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'ResNet-50', color: 'bg-teal-50 text-teal-700 border-teal-200 border-b-2' },
                { label: 'HAM10000', color: 'bg-teal-50 text-teal-700 border-teal-200 border-b-2' },
                { label: 'Grad-CAM++', color: 'bg-teal-50 text-teal-700 border-teal-200 border-b-2' },
                { label: 'FastAPI', color: 'bg-white text-gray-600 border-gray-200 border-b-2' },
                { label: 'React 19', color: 'bg-white text-gray-600 border-gray-200 border-b-2' },
                { label: 'Tailwind v4', color: 'bg-white text-gray-600 border-gray-200 border-b-2' },
                { label: 'Groq', color: 'bg-indigo-50 text-indigo-700 border-indigo-200 border-b-2' },
              ].map(({ label, color }) => (
                <span
                  key={label}
                  className={`px-2 py-0.5 text-xs font-medium rounded border ${color}`}
                >
                  {label}
                </span>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-4">
              Model: PyTorch · Backend: Python 3.11 · Training dataset: HAM10000 (ISIC 2018)
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-gray-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-gray-400">
            © 2026 <span className="font-semibold text-gray-500">SkinSight</span> — Research
            prototype, not a medical device.
          </p>
          <p className="text-xs text-gray-400">
            Built with ResNet-50 · FastAPI · React · Groq
          </p>
        </div>
      </div>
    </footer>
  )
}
