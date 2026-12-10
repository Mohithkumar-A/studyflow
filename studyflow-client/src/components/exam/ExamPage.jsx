import { useState } from 'react'
import { motion } from 'framer-motion'
import { PlusIcon, LockClosedIcon, TrashIcon, PencilIcon } from '@heroicons/react/24/outline'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input, { Select, Textarea } from '../ui/Input'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import { formatDate, daysUntil } from '../../utils/dateUtils'
import toast from 'react-hot-toast'

function countdownStyle(days) {
  if (days === null || days < 0) return { border: 'border-gray-700', badge: 'default', label: 'Past' }
  if (days === 0) return { border: 'border-red-500/50', badge: 'danger', label: 'Today!' }
  if (days < 7) return { border: 'border-red-500/30 bg-red-500/5', badge: 'danger', label: `${days}d left` }
  if (days < 14) return { border: 'border-amber-500/30 bg-amber-500/5', badge: 'warning', label: `${days}d left` }
  return { border: 'border-green-500/20 bg-green-500/4', badge: 'success', label: `${days}d left` }
}

function ExamModal({ isOpen, onClose, onSave, onDelete, exam, subjects }) {
  const [form, setForm] = useState({
    examName: '', subject: '', date: '', time: '', notes: '',
    ...(exam || {}),
  })
  useState(() => { if (exam) setForm({ examName: '', subject: '', date: '', time: '', notes: '', ...exam }) }, [exam])

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={exam ? 'Edit Exam' : 'Add Exam'} size="sm">
      <div className="space-y-4">
        <Input label="Exam Name *" placeholder="e.g. Internal Assessment 1" value={form.examName}
          onChange={e => setForm(f => ({ ...f, examName: e.target.value }))} />
        <div>
          <label className="label">Subject</label>
          {subjects.length > 0 ? (
            <Select value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}>
              <option value="">— Select subject —</option>
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </Select>
          ) : (
            <Input placeholder="e.g. Engineering Mathematics" value={form.subject}
              onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Date *" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
          <Input label="Time" type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} />
        </div>
        <Textarea label="Notes" placeholder="Syllabus, venue, etc." value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
        <div className="flex gap-3 pt-1">
          {exam && <Button variant="danger" size="sm" onClick={() => { onDelete(exam.id); onClose() }}>Delete</Button>}
          <Button variant="secondary" size="sm" onClick={onClose} className="ml-auto">Cancel</Button>
          <Button variant="primary" size="sm" onClick={() => { if (!form.examName || !form.date) return toast.error('Name and date required'); onSave(form); onClose() }}>
            {exam ? 'Save' : 'Add Exam'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export default function ExamPage() {
  const { user } = useAuth()
  const { examTimetable, subjects: portalSubjects } = useData()
  const [manualExams, setManualExams] = useLocalStorage(`studyflow_exams_${user?.id}`, [])
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const subjectNames = portalSubjects.map(s => s.name)

  const handleSave = (data) => {
    if (editing) {
      setManualExams(manualExams.map(e => e.id === editing.id ? { ...e, ...data } : e))
      toast.success('Exam updated')
    } else {
      setManualExams([...manualExams, { ...data, id: Date.now().toString(), source: 'manual' }])
      toast.success('Exam added!')
    }
    setEditing(null)
  }

  const handleDelete = (id) => {
    setManualExams(manualExams.filter(e => e.id !== id))
    toast.success('Exam deleted')
  }

  const allExams = [
    ...examTimetable.map(e => ({ ...e, source: 'portal' })),
    ...manualExams,
  ].filter(e => e.date).sort((a, b) => new Date(a.date) - new Date(b.date))

  const upcoming = allExams.filter(e => daysUntil(e.date) >= 0)
  const past = allExams.filter(e => daysUntil(e.date) < 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Exam Countdown</h1>
          <p className="text-sm text-gray-400 mt-0.5">{upcoming.length} upcoming exam{upcoming.length !== 1 ? 's' : ''}</p>
        </div>
        <Button variant="primary" onClick={() => { setEditing(null); setModalOpen(true) }}>
          <PlusIcon className="h-4 w-4" /> Add Exam
        </Button>
      </div>

      {upcoming.length === 0 ? (
        <EmptyState icon="🎓" message="No upcoming exams" buttonLabel="Add Exam" onButtonClick={() => setModalOpen(true)} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {upcoming.map((exam, i) => {
            const days = daysUntil(exam.date)
            const style = countdownStyle(days)
            return (
              <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                className={`rounded-2xl border ${style.border} p-5 relative`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0 pr-2">
                    <h3 className="font-semibold text-gray-100 truncate">{exam.examName || exam.subject}</h3>
                    {exam.subject && exam.examName && <p className="text-xs text-gray-400 mt-0.5 truncate">{exam.subject}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    {exam.source === 'portal'
                      ? <Badge variant="portal"><LockClosedIcon className="h-3 w-3 mr-0.5" />Portal</Badge>
                      : (
                        <button onClick={() => { setEditing(exam); setModalOpen(true) }}
                          className="rounded-lg p-1.5 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10">
                          <PencilIcon className="h-4 w-4" />
                        </button>
                      )
                    }
                  </div>
                </div>
                <p className="text-sm text-gray-400">{formatDate(exam.date)}{exam.time ? ` · ${exam.time}` : ''}</p>
                {exam.venue && <p className="text-xs text-cyan-400 mt-0.5">{exam.venue}</p>}
                {exam.notes && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{exam.notes}</p>}
                <div className="mt-3">
                  <Badge variant={style.badge}>{style.label}</Badge>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {past.length > 0 && (
        <div>
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-gray-500 mb-3">Completed Exams</h2>
          <div className="space-y-2">
            {past.map((exam, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-gray-800 bg-gray-900/50 px-4 py-3 opacity-60">
                <div>
                  <p className="text-sm font-medium text-gray-400 line-through">{exam.examName || exam.subject}</p>
                  <p className="text-xs text-gray-600">{formatDate(exam.date)}</p>
                </div>
                <Badge variant="default">Past</Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      <ExamModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditing(null) }}
        onSave={handleSave}
        onDelete={handleDelete}
        exam={editing}
        subjects={subjectNames}
      />
    </div>
  )
}
