import { useState, useEffect } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input, { Select, Textarea } from '../ui/Input'
import { useData } from '../../context/DataContext'

const REMINDER_OPTIONS = [
  { value: 'once',   label: 'Once' },
  { value: 'daily',  label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'custom', label: 'Custom' },
]

const empty = {
  taskName: '', description: '', subject: '',
  date: new Date().toISOString().slice(0, 10),
  time: '', reminderFrequency: 'once', priority: 'medium',
}

const PRIORITY_STYLES = {
  high:   { active: 'border-red-500 bg-red-500/20 text-red-300',   dot: 'bg-red-500' },
  medium: { active: 'border-amber-500 bg-amber-500/20 text-amber-300', dot: 'bg-amber-500' },
  low:    { active: 'border-green-500 bg-green-500/20 text-green-300', dot: 'bg-green-500' },
}

export default function TaskModal({ isOpen, onClose, onSave, onDelete, task = null }) {
  const { subjects: portalSubjects } = useData()
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (task) setForm({ ...empty, ...task })
    else setForm({ ...empty, date: new Date().toISOString().slice(0, 10) })
    setErrors({})
  }, [task, isOpen])

  const set = (field, val) => setForm(f => ({ ...f, [field]: val }))

  const validate = () => {
    const e = {}
    if (!form.taskName.trim()) e.taskName = 'Task name is required'
    if (!form.date) e.date = 'Date is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    onSave(form)
    onClose()
  }

  const subjectOptions = portalSubjects?.length ? portalSubjects.map(s => s.name) : []

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={task ? 'Edit Task' : 'Add New Task'} size="md">
      <div className="space-y-4">
        <Input
          label="Task Name *"
          placeholder="e.g. Complete assignment 3"
          value={form.taskName}
          onChange={e => set('taskName', e.target.value)}
          error={errors.taskName}
        />

        <Textarea
          label="Description"
          placeholder="Optional details…"
          rows={2}
          value={form.description}
          onChange={e => set('description', e.target.value)}
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Subject</label>
            {subjectOptions.length > 0 ? (
              <Select value={form.subject} onChange={e => set('subject', e.target.value)}>
                <option value="">None</option>
                {subjectOptions.map(s => <option key={s} value={s}>{s}</option>)}
              </Select>
            ) : (
              <Input
                placeholder="e.g. Mathematics"
                value={form.subject}
                onChange={e => set('subject', e.target.value)}
              />
            )}
          </div>
          <Input
            label="Date *"
            type="date"
            value={form.date}
            onChange={e => set('date', e.target.value)}
            error={errors.date}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Time"
            type="time"
            value={form.time}
            onChange={e => set('time', e.target.value)}
          />
          <Select
            label="Reminder"
            value={form.reminderFrequency}
            onChange={e => set('reminderFrequency', e.target.value)}
          >
            {REMINDER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </div>

        {/* FIX 12: Priority selector */}
        <div>
          <label className="label">Priority</label>
          <div className="flex gap-3">
            {['high', 'medium', 'low'].map(p => {
              const style = PRIORITY_STYLES[p]
              const isActive = form.priority === p
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => set('priority', p)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all text-sm font-medium ${
                    isActive ? style.active : 'border-gray-600 text-gray-400 hover:border-gray-500'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${style.dot}`} />
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex justify-between pt-2">
          {task && onDelete ? (
            <Button variant="danger" size="sm" onClick={() => { onDelete(task.id); onClose() }}>Delete</Button>
          ) : <div />}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={handleSubmit}>{task ? 'Save Changes' : 'Add Task'}</Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
