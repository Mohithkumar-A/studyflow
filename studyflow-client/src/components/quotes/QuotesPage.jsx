import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { PlusIcon, PencilIcon, TrashIcon, XMarkIcon, CheckIcon } from '@heroicons/react/24/outline'
import { useAuth } from '../../context/AuthContext'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import allQuotes from '../../data/quotes.json'
import Badge from '../ui/Badge'

const NOTE_COLORS = [
  { bg: 'bg-yellow-400/15 border-yellow-400/30', text: 'text-yellow-100', accent: 'text-yellow-400' },
  { bg: 'bg-green-400/15 border-green-400/30',  text: 'text-green-100',  accent: 'text-green-400' },
  { bg: 'bg-pink-400/15 border-pink-400/30',    text: 'text-pink-100',   accent: 'text-pink-400' },
  { bg: 'bg-sky-400/15 border-sky-400/30',      text: 'text-sky-100',    accent: 'text-sky-400' },
  { bg: 'bg-purple-400/15 border-purple-400/30',text: 'text-purple-100', accent: 'text-purple-400' },
]

const CAT_COLORS = { focus: 'primary', discipline: 'accent', persistence: 'success', exam: 'warning', health: 'info', success: 'portal' }

function getDailyQuote() {
  const today = new Date().toISOString().slice(0, 10)
  const idx = today.split('-').reduce((a, n) => a + parseInt(n), 0) % allQuotes.length
  return allQuotes[idx]
}

function StickyNote({ note, onEdit, onDelete, index }) {
  const colorScheme = NOTE_COLORS[note.colorIdx ?? (index % NOTE_COLORS.length)]
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.92, rotate: -1 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      exit={{ opacity: 0, scale: 0.88 }}
      transition={{ duration: 0.3 }}
      className={`relative rounded-2xl border p-5 break-inside-avoid ${colorScheme.bg}`}
    >
      <p className={`text-sm leading-relaxed font-medium ${colorScheme.text} mb-3`}>
        {note.text}
      </p>
      {note.author && <p className={`text-xs ${colorScheme.accent}`}>— {note.author}</p>}
      {note.category && (
        <div className="mt-2">
          <Badge variant={CAT_COLORS[note.category] || 'default'}>{note.category}</Badge>
        </div>
      )}
      {note.isPersonal && (
        <div className="absolute top-3 right-3 flex gap-1">
          <button onClick={() => onEdit(note)} className={`rounded-lg p-1 ${colorScheme.accent} opacity-60 hover:opacity-100 transition-opacity`}>
            <PencilIcon className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => onDelete(note.id)} className="rounded-lg p-1 text-red-400 opacity-60 hover:opacity-100 transition-opacity">
            <TrashIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </motion.div>
  )
}

export default function QuotesPage() {
  const { user } = useAuth()
  const [userNotes, setUserNotes] = useLocalStorage(`studyflow_notes_${user?.id}`, [])
  const [addOpen, setAddOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ text: '', author: '', category: '' })
  const dailyQuote = getDailyQuote()

  const handleSave = () => {
    if (!form.text.trim()) return
    if (editing) {
      setUserNotes(userNotes.map(n => n.id === editing.id ? { ...n, ...form } : n))
    } else {
      setUserNotes([...userNotes, {
        id: Date.now().toString(),
        ...form,
        isPersonal: true,
        colorIdx: Math.floor(Math.random() * NOTE_COLORS.length),
        createdAt: new Date().toISOString(),
      }])
    }
    setForm({ text: '', author: '', category: '' })
    setEditing(null)
    setAddOpen(false)
  }

  const handleEdit = (note) => {
    setEditing(note)
    setForm({ text: note.text, author: note.author || '', category: note.category || '' })
    setAddOpen(true)
  }

  const handleDelete = (id) => setUserNotes(userNotes.filter(n => n.id !== id))

  // Mix library quotes + user notes, shuffle
  const allNotes = useMemo(() => {
    const lib = allQuotes.map((q, i) => ({ ...q, id: `q-${q.id}`, colorIdx: i % NOTE_COLORS.length, isPersonal: false }))
    return [...userNotes, ...lib]
  }, [userNotes])

  return (
    <div className="space-y-6">
      {/* Daily featured quote */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-700 via-purple-600 to-blue-700 p-8 text-center"
      >
        <div className="absolute top-4 left-8 font-display text-8xl leading-none text-white/10 select-none">"</div>
        <p className="relative font-display text-xl font-semibold text-white leading-relaxed max-w-2xl mx-auto">
          {dailyQuote.text}
        </p>
        <p className="mt-4 text-purple-200 text-sm">— {dailyQuote.author}</p>
        <Badge variant="accent" className="mt-3">{dailyQuote.category}</Badge>
      </motion.div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Motivation Board</h1>
          <p className="text-sm text-gray-400 mt-0.5">{allNotes.length} notes · {userNotes.length} personal</p>
        </div>
        <button
          onClick={() => { setEditing(null); setForm({ text: '', author: '', category: '' }); setAddOpen(true) }}
          className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-500 transition-all active:scale-95"
        >
          <PlusIcon className="h-4 w-4" /> Add Note
        </button>
      </div>

      {/* Add/Edit form */}
      <AnimatePresence>
        {addOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-2xl border border-purple-500/30 bg-purple-500/8 p-5 overflow-hidden"
          >
            <div className="space-y-3">
              <textarea
                placeholder="Your quote, tip, or reminder…"
                value={form.text}
                onChange={e => setForm(f => ({ ...f, text: e.target.value }))}
                rows={3}
                className="w-full rounded-xl border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm text-gray-100 placeholder-gray-500 outline-none focus:border-purple-500 resize-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Author (optional)"
                  value={form.author}
                  onChange={e => setForm(f => ({ ...f, author: e.target.value }))}
                  className="rounded-xl border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm text-gray-100 placeholder-gray-500 outline-none focus:border-purple-500"
                />
                <select
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  className="rounded-xl border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm text-gray-100 outline-none focus:border-purple-500"
                >
                  <option value="">Category (optional)</option>
                  {['focus','discipline','persistence','exam','health','success'].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 justify-end">
                <button onClick={() => { setAddOpen(false); setEditing(null) }}
                  className="rounded-xl border border-gray-700 bg-gray-800 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700">
                  Cancel
                </button>
                <button onClick={handleSave}
                  className="rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-500 flex items-center gap-2">
                  <CheckIcon className="h-4 w-4" />
                  {editing ? 'Save' : 'Add Note'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Masonry grid */}
      <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4">
        <AnimatePresence>
          {allNotes.map((note, i) => (
            <StickyNote
              key={note.id}
              note={note}
              index={i}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}
