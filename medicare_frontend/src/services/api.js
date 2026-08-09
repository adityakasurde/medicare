const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'
const request = async (path, options = {}) => {
  const token = localStorage.getItem('medicare_token')
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } })
  const body = await response.json().catch(() => null)
  if (!response.ok) throw new Error(body?.message || 'We could not complete that request.')
  return body
}
export const api = { get: (path) => request(path), post: (path, data) => request(path, { method: 'POST', body: JSON.stringify(data) }), put: (path, data) => request(path, { method: 'PUT', body: JSON.stringify(data) }) }
