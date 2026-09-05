import { useState, useEffect } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input, { Select } from '../ui/Input'

const DAYS_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const HOURS = Array.from({ length: 15 }, (_, i) => i + 7) // 7am to 9pm

export default function SessionModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  session     = null,
  defaultDay  = null,
  defaultHour = null,
}) {
  // Bug 5 fixed: color included in initial state and preserved in both branches of useEffect
  const [form, setForm] = useState({
    subject:   '',
    topic:     '',
    classroom: '',
    day:       'Monday',
    time:      '9',
    color:     'purple',
  })

  // Bug 7 fixed: track whether user has attempted to submit (to show inline error)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    // Reset submitted flag whenever modal opens/closes or session changes
    setSubmitted(false)

    if (session) {
      // Bug 5 fixed: color is now preserved from the existing session
      setForm({
        subject:   session.subject   || '',
        topic:     session.topic     || '',
        classroom: session.classroom || '',
        day:       session.day       || 'Monday',
        time:      String(session.time  || 9),
        color:     session.color     || 'purple',
      })
    } else {
      // Bug 6 fixed: use `?? 9` (nullish coalescing) instead of `|| 9`
      // so hour=0 (valid JS value) doesn't incorrectly fall back to 9
      setForm({
        subject:   '',
        topic:     '',
        classroom: '',
        day:       defaultDay  ?? 'Monday',
        time:      String(defaultHour ?? 9),
        color:     'purple',
      })
    }
  }, [session, isOpen, defaultDay, defaultHour])

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

  const handleSubmit = () => {
    setSubmitted(true)
    // Bug 7 fixed: show inline error instead of silently doing nothing
    if (!form.subject.trim()) return
    onSave({ ...form })
    onClose()
  }

  const subjectError = submitted && !form.subject.trim()

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={session ? 'Edit Study Block' : 'Add Study Block'}
      size="sm"
    >
      <div className="space-y-4">

        {/* Subject field — Bug 7 fixed: shows error message on failed submit */}
        <div>
          <Input
            label="Subject / Topic *"
            placeholder="e.g. Mathematics"
            value={form.subject}
            onChange={e => set('subject', e.target.value)}
            className={subjectError ? 'border-red-500 focus:ring-red-500' : ''}
          />
          {subjectError && (
            <p className="mt-1 text-xs text-red-400">Subject is required</p>
          )}
        </div>

        <Input
          label="Notes / Topic"
          placeholder="e.g. Chapter 5 revision"
          value={form.topic}
          onChange={e => set('topic', e.target.value)}
        />

        <div className="grid grid-cols-2 gap-3">
          <Select label="Day" value={form.day} onChange={e => set('day', e.target.value)}>
            {DAYS_FULL.map(d => <option key={d} value={d}>{d}</option>)}
          </Select>

          <Select label="Hour" value={form.time} onChange={e => set('time', e.target.value)}>
            {HOURS.map(h => {
              const ampm = h >= 12 ? 'PM' : 'AM'
              const h12  = h % 12 || 12
              return (
                <option key={h} value={String(h)}>
                  {h12}:00 {ampm}
                </option>
              )
            })}
          </Select>
        </div>

        <div className="flex justify-between pt-2">
          {session && onDelete ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => { onDelete(session.id); onClose() }}
            >
              Delete
            </Button>
          ) : <div />}

          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={handleSubmit}>
              {session ? 'Save' : 'Add Block'}
            </Button>
          </div>
        </div>

      </div>
    </Modal>
  )
}
