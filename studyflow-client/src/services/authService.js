import api from './api'
export const login = (email, password) => api.post('/api/auth/login', { email, password })
export const signup = (name, email, password) => api.post('/api/auth/signup', { name, email, password })
export const forgotPassword = (email) => api.post('/api/auth/forgot-password', { email })
