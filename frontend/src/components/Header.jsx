import { Link, useLocation, useNavigate } from 'react-router-dom'

/**
 * Header — sticky top bar with working nav.
 * Updated branding: "Skin Sight" (was "DermAI Research").
 * Nav includes: Analyse (scroll), Model Details, Tested Results, Docs ↗
 */
export default function Header() {
  const location = useLocation()
  const navigate = useNavigate()

  function handleAnalyseClick(e) {
    e.preventDefault()
    if (location.pathname !== '/') {
      navigate('/')
      setTimeout(() => scrollToAnalyse(), 150)
    } else {
      scrollToAnalyse()
    }
  }

  function scrollToAnalyse() {
    const el = document.getElementById('analyse-section')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const isActive = (path) => location.pathname === path

  const navLinkClass = (path) =>
    `px-3 py-1.5 rounded-md text-sm font-medium transition-colors duration-150 ${
      isActive(path)
        ? 'text-teal-700 bg-teal-50'
        : 'text-gray-600 hover:text-teal-600 hover:bg-teal-50'
    }`

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
      <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">

        {/* Wordmark */}
        <Link to="/" className="flex items-center gap-2 group">
          <span className="text-teal-600 text-lg select-none transition-transform duration-200 group-hover:scale-110">🩺</span>
          <span className="text-sm font-semibold text-gray-900 tracking-tight">
            Skin
            <span className="text-teal-600">Sight</span>
          </span>
        </Link>

        {/* Nav */}
        <nav className="flex items-center gap-0.5">
          <button
            onClick={handleAnalyseClick}
            className="px-3 py-1.5 rounded-md text-sm font-medium text-gray-600
                       hover:text-teal-600 hover:bg-teal-50 transition-colors duration-150
                       cursor-pointer border-0 bg-transparent"
          >
            Analyse
          </button>
          <Link to="/model-info" className={navLinkClass('/model-info')}>
            Model Details
          </Link>
          <Link to="/tested-results" className={navLinkClass('/tested-results')}>
            Tested Results
          </Link>
          <a
            href="http://localhost:8000/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-md text-sm font-medium text-gray-600
                       hover:text-teal-600 hover:bg-teal-50 transition-colors duration-150"
          >
            Docs ↗
          </a>
        </nav>
      </div>
    </header>
  )
}
