import { createContext, useContext, useEffect } from 'react'

// Dark mode is permanent — no toggle
const ThemeContext = createContext({ isDark: true })

export function ThemeProvider({ children }) {
  useEffect(() => {
    // Always force dark mode
    document.documentElement.classList.add('dark')
    document.documentElement.classList.remove('light')
    localStorage.removeItem('studyflow_theme')
  }, [])

  return (
    <ThemeContext.Provider value={{ isDark: true, theme: 'dark', toggleTheme: () => {} }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
