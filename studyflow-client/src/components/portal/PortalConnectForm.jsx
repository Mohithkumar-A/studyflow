import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { EyeIcon, EyeSlashIcon, ShieldCheckIcon } from '@heroicons/react/24/outline'
import { usePortal } from '../../hooks/usePortal'
import Button from '../ui/Button'
import Input from '../ui/Input'

const STEPS = [
  { label: 'Logging in to eCampus…', icon: '🔐' },
  { label: 'Fetching timetable…', icon: '📅' },
  { label: 'Fetching marks…', icon: '📊' },
  { label: 'Fetching attendance…', icon: '📋' },
  { label: 'Done!', icon: '✅' },
]

export default function PortalConnectForm() {
  const { connect } = usePortal()
  const [form, setForm] = useState({ username: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [errors, setErrors] = useState({})
  const [connecting, setConnecting] = useState(false)
  const [stepIdx, setStepIdx] = useState(0)

  const validate = () => {
    const e = {}
    if (!form.username.trim()) e.username = 'Username is required'
    if (!form.password.trim()) e.password = 'Password is required'
    setErrors(e)
    return !Object.keys(e).length
  }

  const handleConnect = async () => {
    if (!validate()) return
    setConnecting(true)
    setStepIdx(0)

    // Animate through steps while connect runs in background
    const stepTimer = async () => {
      for (let i = 1; i < STEPS.length - 1; i++) {
        await new Promise(r => setTimeout(r, 700))
        setStepIdx(i)
      }
    }
    stepTimer()

    const result = await connect(form)
    // Always exit connecting state — success or fail
    setConnecting(false)
    setStepIdx(0)
    if (!result.success) {
      // error toast already shown by usePortal
    }
    // On success, PortalPage re-renders automatically because isConnected flips to true
  }

  if (connecting) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md mx-auto rounded-2xl border border-gray-800 bg-gray-900 p-8 text-center"
      >
        <div className="mb-6">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 text-2xl mb-4">
            {STEPS[stepIdx]?.icon}
          </div>
          <p className="text-base font-semibold text-white">{STEPS[stepIdx]?.label}</p>
        </div>

        <div className="space-y-2">
          {STEPS.map((step, i) => (
            <div key={i} className={`flex items-center gap-3 rounded-xl px-4 py-2.5 transition-all ${
              i < stepIdx ? 'bg-green-500/10' : i === stepIdx ? 'bg-blue-500/15 border border-blue-500/30' : 'opacity-40'
            }`}>
              <span className="text-sm">{step.icon}</span>
              <span className={`text-sm font-medium ${i === stepIdx ? 'text-blue-300' : i < stepIdx ? 'text-green-400' : 'text-gray-500'}`}>
                {step.label}
              </span>
              {i < stepIdx && <span className="ml-auto text-green-500 text-xs">✓</span>}
              {i === stepIdx && (
                <svg className="ml-auto h-4 w-4 animate-spin text-blue-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-md mx-auto"
    >
      {/* Security notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/8 px-4 py-3 mb-6">
        <ShieldCheckIcon className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-amber-200/80 leading-relaxed">
          Your credentials are encrypted and used only to fetch your academic data. They are never stored in plain text.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-800 bg-gray-900 p-6 space-y-4">
        <div className="text-center mb-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/15 text-2xl mb-3">
            🎓
          </div>
          <h2 className="font-display text-lg font-bold text-white">Connect eCampus Portal</h2>
          <p className="text-sm text-gray-400 mt-1">Enter your PSG eCampus credentials</p>
        </div>

        <Input
          label="eCampus Username"
          placeholder="Your username"
          value={form.username}
          onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
          error={errors.username}
          autoComplete="username"
        />

        <div>
          <label className="label">eCampus Password</label>
          <div className="relative">
            <Input
              type={showPass ? 'text' : 'password'}
              placeholder="Your password"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              error={errors.password}
              autoComplete="current-password"
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPass(v => !v)}
              className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-200 transition-colors"
            >
              {showPass ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <Button variant="primary" onClick={handleConnect} className="w-full justify-center py-3 mt-2">
          Connect Portal
        </Button>
      </div>
    </motion.div>
  )
}
