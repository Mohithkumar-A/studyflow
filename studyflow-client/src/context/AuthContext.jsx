import { createContext, useContext, useReducer, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'

const AuthContext = createContext(null)

const initialState = {
  user: null,
  token: null,
  isLoading: true,
}

function authReducer(state, action) {
  switch (action.type) {
    case 'SET_AUTH':
      return { ...state, user: action.user, token: action.token, isLoading: false }
    case 'CLEAR_AUTH':
      return { ...state, user: null, token: null, isLoading: false }
    case 'SET_LOADING':
      return { ...state, isLoading: action.value }
    default:
      return state
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState)

  useEffect(() => {
    const stored = localStorage.getItem('studyflow_auth')
    if (stored) {
      try {
        const { token, user } = JSON.parse(stored)
        if (token && user) {
          dispatch({ type: 'SET_AUTH', user, token })
        } else {
          dispatch({ type: 'SET_LOADING', value: false })
        }
      } catch {
        dispatch({ type: 'SET_LOADING', value: false })
      }
    } else {
      dispatch({ type: 'SET_LOADING', value: false })
    }
  }, [])

  const login = async (email, password, remember = true) => {
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/login`, { email, password })
      const { token, user } = res.data
      dispatch({ type: 'SET_AUTH', user, token })
      if (remember) {
        localStorage.setItem('studyflow_auth', JSON.stringify({ token, user }))
      } else {
        sessionStorage.setItem('studyflow_auth', JSON.stringify({ token, user }))
      }
      // Request notification permission on first login
      if (Notification && Notification.permission === 'default') {
        Notification.requestPermission()
      }
      return { success: true }
    } catch (err) {
      const message = err.response?.data?.message || 'Invalid email or password'
      toast.error(message)
      return { success: false, message }
    }
  }

  const signup = async (name, email, password) => {
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/signup`, { name, email, password })
      const { token, user } = res.data
      dispatch({ type: 'SET_AUTH', user, token })
      localStorage.setItem('studyflow_auth', JSON.stringify({ token, user }))
      if (Notification && Notification.permission === 'default') {
        Notification.requestPermission()
      }
      return { success: true }
    } catch (err) {
      const message = err.response?.data?.message || 'Signup failed. Please try again.'
      toast.error(message)
      return { success: false, message }
    }
  }

  const logout = () => {
    dispatch({ type: 'CLEAR_AUTH' })
    localStorage.removeItem('studyflow_auth')
    sessionStorage.removeItem('studyflow_auth')
  }

  const isAuthenticated = !!state.token

  return (
    <AuthContext.Provider value={{ ...state, login, signup, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
