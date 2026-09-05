import { useState, useEffect } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input, { Select } from '../ui/Input'

const FREQ = ['Daily', 'Weekdays', 'Weekends', 'Weekly']
const empty = { name: '', frequency: 'Daily' }

export default function HabitModal({ isOpen, onClose, onSave, onDelete, habit = null }) {
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')

  useEffect(() => {
    setForm(habit ? { name: habit.name || '', frequency: habit.frequency || 'Daily' } : empty)
    setError('')
  }, [habit, isOpen])

  const handleSubmit = () => {
    if (!form.name.trim()) { setError('Habit name is required'); return }
    onSave(form)
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={habit ? 'Edit Habit' : 'New Habit'} size="sm">
      <div className="space-y-4">
        <Input
          label="Habit Name *"
          placeholder="e.g. Morning exercise, Read 30 mins"
          value={form.name}
          onChange={e => { setForm(f => ({ ...f, name: e.target.value })); setError('') }}
          error={error}
        />
        <Select label="Frequency" value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))}>
          {FREQ.map(f => <option key={f} value={f}>{f}</option>)}
        </Select>
        <div className="flex justify-between pt-2">
          {habit && onDelete ? (
            <Button variant="danger" size="sm" onClick={() => { onDelete(habit.id); onClose() }}>Delete</Button>
          ) : <div />}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={handleSubmit}>{habit ? 'Save' : 'Add Habit'}</Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
