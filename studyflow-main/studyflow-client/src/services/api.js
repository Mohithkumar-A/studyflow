import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  timeout: 15000,
})

// Request interceptor: attach Bearer token
api.interceptors.request.use(config => {
  const stored = localStorage.getItem('studyflow_auth') || sessionStorage.getItem('studyflow_auth')
  if (stored) {
    try {
      const { token } = JSON.parse(stored)
      if (token) config.headers['Authorization'] = `Bearer ${token}`
    } catch { /* ignore */ }
  }
  return config
}, error => Promise.reject(error))

// Response interceptor: handle 401
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('studyflow_auth')
      sessionStorage.removeItem('studyflow_auth')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
