import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { DataProvider } from './context/DataContext'
import { NotifProvider } from './context/NotifContext'
import ProtectedRoute from './components/auth/ProtectedRoute'
import LoginPage from './components/auth/LoginPage'
import SignupPage from './components/auth/SignupPage'
import AppLayout from './components/layout/AppLayout'
import MotivationPopup from './components/ui/MotivationPopup'

// Lazy-load pages
import { lazy, Suspense } from 'react'
const DashboardPage    = lazy(() => import('./components/dashboard/DashboardPage'))
const TasksPage        = lazy(() => import('./components/tasks/TasksPage'))
const TimetablePage    = lazy(() => import('./components/timetable/TimetablePage'))
const HabitsPage       = lazy(() => import('./components/habits/HabitsPage'))
const GradesPage       = lazy(() => import('./components/grades/GradesPage'))
const AnalyticsPage    = lazy(() => import('./components/analytics/AnalyticsPage'))
const SwotPage         = lazy(() => import('./components/swot/SwotPage'))
const DistractionPage  = lazy(() => import('./components/distraction/DistractionPage'))
const ProductivityPage = lazy(() => import('./components/productivity/ProductivityPage'))
const ExamPage         = lazy(() => import('./components/exam/ExamPage'))
const QuotesPage       = lazy(() => import('./components/quotes/QuotesPage'))
const PortalPage       = lazy(() => import('./components/portal/PortalPage'))
const ResultsPage      = lazy(() => import('./components/results/ResultsPage'))

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-3">
        <svg className="h-8 w-8 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <span className="text-sm text-gray-400">Loading…</span>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DataProvider>
          <NotifProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />

                <Route element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    <Route path="/dashboard" element={
                      <Suspense fallback={<PageLoader />}><DashboardPage /></Suspense>
                    } />
                    <Route path="/dashboard/tasks" element={
                      <Suspense fallback={<PageLoader />}><TasksPage /></Suspense>
                    } />
                    <Route path="/dashboard/timetable" element={
                      <Suspense fallback={<PageLoader />}><TimetablePage /></Suspense>
                    } />
                    <Route path="/dashboard/habits" element={
                      <Suspense fallback={<PageLoader />}><HabitsPage /></Suspense>
                    } />
                    <Route path="/dashboard/grades" element={
                      <Suspense fallback={<PageLoader />}><GradesPage /></Suspense>
                    } />
                    <Route path="/dashboard/analytics" element={
                      <Suspense fallback={<PageLoader />}><AnalyticsPage /></Suspense>
                    } />
                    <Route path="/dashboard/swot" element={
                      <Suspense fallback={<PageLoader />}><SwotPage /></Suspense>
                    } />
                    <Route path="/dashboard/distraction" element={
                      <Suspense fallback={<PageLoader />}><DistractionPage /></Suspense>
                    } />
                    <Route path="/dashboard/productivity" element={
                      <Suspense fallback={<PageLoader />}><ProductivityPage /></Suspense>
                    } />
                    <Route path="/dashboard/exams" element={
                      <Suspense fallback={<PageLoader />}><ExamPage /></Suspense>
                    } />
                    <Route path="/dashboard/quotes" element={
                      <Suspense fallback={<PageLoader />}><QuotesPage /></Suspense>
                    } />
                    <Route path="/dashboard/results" element={
                      <Suspense fallback={<PageLoader />}><ResultsPage /></Suspense>
                    } />
                    <Route path="/dashboard/portal" element={
                      <Suspense fallback={<PageLoader />}><PortalPage /></Suspense>
                    } />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>

              <MotivationPopup />
              <Toaster
                position="top-right"
                toastOptions={{
                  style: {
                    background: '#1f2937',
                    color: '#f3f4f6',
                    border: '1px solid #374151',
                    borderRadius: '12px',
                    fontSize: '14px',
                  },
                  success: { iconTheme: { primary: '#16a34a', secondary: '#fff' } },
                  error: { iconTheme: { primary: '#dc2626', secondary: '#fff' } },
                }}
              />
            </BrowserRouter>
          </NotifProvider>
        </DataProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
