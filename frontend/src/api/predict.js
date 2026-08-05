/**
 * api/predict.js
 *
 * Thin wrapper around the FastAPI /predict endpoint.
 * Will be implemented in the next step.
 */

// In dev, VITE_API_URL is not set — requests use the same origin and are
// forwarded to FastAPI via the Vite proxy configured in vite.config.js.
// In production, set VITE_API_URL to the deployed backend URL.
const API_BASE = import.meta.env.VITE_API_URL ?? ''

/**
 * POST /predict
 * @param {File} imageFile
 * @returns {Promise<Object>} prediction result dict from the backend
 */
export async function predict(imageFile) {
  const form = new FormData()
  form.append('file', imageFile)

  const response = await fetch(`${API_BASE}/predict`, {
    method: 'POST',
    body: form,
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.detail ?? `HTTP ${response.status}`)
  }

  return response.json()
}

/**
 * GET /health
 * @returns {Promise<{status: string}>}
 */
export async function healthCheck() {
  const response = await fetch(`${API_BASE}/health`)
  return response.json()
}
