import { useRef } from 'react'

export default function UploadZone({
  file,
  previewUrl,
  isLoading,
  error,
  onFileSelect,
  onClear,
  onAnalyze,
}) {
  const fileInputRef = useRef(null)

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }

  const handleFile = (selectedFile) => {
    if (!selectedFile.type.startsWith('image/')) {
      alert('Please upload an image file (JPEG or PNG).')
      return
    }
    onFileSelect(selectedFile)
  }

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <span className="text-xs font-semibold text-[#164176] tracking-widest uppercase">
          Step 01
        </span>
        <div className="flex-1 h-px bg-gray-100" />
      </div>
      <h2 className="text-base font-semibold text-gray-900 mb-1">
        📸 Upload Dermoscopic Image
      </h2>
      <p className="text-sm text-gray-500 leading-relaxed mb-5">
        Drop or select a dermoscopy image (JPEG · PNG). The model accepts standard clinical photographs.
      </p>

      {/* Drag & Drop Zone */}
      {!file ? (
        <div
          className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200
                     rounded-xl p-10 bg-gray-50 hover:bg-blue-50/40 hover:border-[#164176]
                     transition-colors cursor-pointer"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <svg className="w-10 h-10 mb-3 text-[#164176]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <p className="text-sm font-semibold text-gray-600 mb-1">Click or drag image here</p>
          <p className="text-xs text-gray-400">JPEG, PNG — up to 10 MB</p>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/jpeg, image/png"
            onChange={handleFileChange}
          />
        </div>
      ) : (
        <div className="border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
          {/* Preview */}
          <div className="relative w-full" style={{ maxHeight: '320px' }}>
            <img
              src={previewUrl}
              alt="Selected dermoscopic image preview"
              className="w-full object-contain"
              style={{ maxHeight: '320px' }}
            />
            <div className="absolute top-3 left-3 bg-white/90 backdrop-blur text-xs font-semibold px-2 py-1 rounded shadow-sm border border-gray-200">
              Dermoscopic Image
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 p-4">
            <button
              onClick={onClear}
              disabled={isLoading}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-600 bg-white border
                         border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Clear
            </button>
            <button
              onClick={onAnalyze}
              disabled={isLoading}
              id="analyze-btn"
              className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-[#0b2540] rounded-lg
                         hover:bg-[#10335c] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Analyzing…
                </>
              ) : (
                'Analyze →'
              )}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg">
          <span className="font-semibold">Error:</span> {error}
        </div>
      )}
    </div>
  )
}
