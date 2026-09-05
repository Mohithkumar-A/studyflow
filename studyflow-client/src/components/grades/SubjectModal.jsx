import { useState, useEffect } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input from '../ui/Input'

const empty = { name: '', credits: '3', semester: '1' }

export default function SubjectModal({ isOpen, onClose, onSave, onDelete, subject = null }) {
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const isEdit = !!subject?.id

  useEffect(() => {
    if (isOpen) {
      setForm(subject ? { name: subject.name, credits: subject.credits, semester: subject.semester } : empty)
      setErrors({})
    }
  }, [isOpen, subject])

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Subject name is required'
    if (!form.credits || parseFloat(form.credits) <= 0) e.credits = 'Credits must be > 0'
    setErrors(e)
    return !Object.keys(e).length
  }

  const handleSubmit = () => {
    if (!validate()) return
    onSave({ ...form, credits: parseFloat(form.credits) })
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit Subject' : 'Add Subject'} size="sm">
      <div className="space-y-4">
        <Input
          label="Subject Name *"
          placeholder="e.g. Engineering Mathematics"
          value={form.name}
          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          error={errors.name}
        />
        <Input
          label="Credits *"
          type="number"
          step="0.01"
          min="0"
          placeholder="3"
          value={form.credits}
          onChange={e => setForm(f => ({ ...f, credits: e.target.value }))}
          error={errors.credits}
        />
        <div className="flex gap-3 pt-1">
          {isEdit && onDelete && (
            <Button variant="danger" size="sm" onClick={() => { onDelete(subject.id); onClose() }}>Delete</Button>
          )}
          <Button variant="secondary" size="sm" onClick={onClose} className="ml-auto">Cancel</Button>
          <Button variant="primary" size="sm" onClick={handleSubmit}>{isEdit ? 'Save' : 'Add'}</Button>
        </div>
      </div>
    </Modal>
  )
}
