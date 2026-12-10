import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { PlusIcon, FunnelIcon } from '@heroicons/react/24/outline'
import { useTasks } from '../../hooks/useTasks'
import { useData } from '../../context/DataContext'
import TaskTable from './TaskTable'
import TaskModal from './TaskModal'
import Button from '../ui/Button'
import { isToday, parseISO } from 'date-fns'

const TABS = ['All', 'Today', 'Pending', 'Completed']

export default function TasksPage() {
  const { tasks, addTask, editTask, deleteTask, toggleComplete } = useTasks()
  const { subjects: portalSubjects } = useData()
  const [activeTab, setActiveTab] = useState('All')
  const [filterSubject, setFilterSubject] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)

  const subjectOptions = [...new Set(tasks.map(t => t.subject).filter(Boolean))]

  const filtered = useMemo(() => {
    let list = [...tasks]
    if (activeTab === 'Today') list = list.filter(t => { try { return isToday(parseISO(t.date)) } catch { return false } })
    if (activeTab === 'Pending') list = list.filter(t => !t.completed)
    if (activeTab === 'Completed') list = list.filter(t => t.completed)
    if (filterSubject) list = list.filter(t => t.subject === filterSubject)
    const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }
    return list.sort((a, b) => {
      // Sort by priority first, then date
      const pDiff = (PRIORITY_ORDER[a.priority || 'medium'] ?? 1) - (PRIORITY_ORDER[b.priority || 'medium'] ?? 1)
      if (pDiff !== 0) return pDiff
      return new Date(a.date) - new Date(b.date)
    })
  }, [tasks, activeTab, filterSubject])

  const openAdd = () => { setEditingTask(null); setModalOpen(true) }
  const openEdit = (task) => { setEditingTask(task); setModalOpen(true) }

  const handleSave = (form) => {
    if (editingTask) editTask(editingTask.id, form)
    else addTask(form)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Task Manager</h1>
          <p className="text-sm text-gray-500 mt-0.5">{tasks.filter(t => !t.completed).length} pending · {tasks.filter(t => t.completed).length} completed</p>
        </div>
        <Button variant="primary" onClick={openAdd}>
          <PlusIcon className="h-4 w-4" /> Add Task
        </Button>
      </div>

      {/* Tabs + Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex border-b border-gray-800">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === tab ? 'border-b-2 border-blue-500 text-blue-400' : 'text-gray-500 hover:text-gray-300'}`}
            >
              {tab}
              {tab === 'Today' && (
                <span className="ml-1.5 rounded-full bg-gray-800 px-1.5 py-0.5 text-xs text-gray-400">
                  {tasks.filter(t => { try { return isToday(parseISO(t.date)) } catch { return false } }).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {subjectOptions.length > 0 && (
          <div className="flex items-center gap-2">
            <FunnelIcon className="h-4 w-4 text-gray-500" />
            <select
              className="rounded-xl border border-gray-700 bg-gray-800 px-3 py-1.5 text-sm text-gray-300 outline-none focus:border-blue-500"
              value={filterSubject}
              onChange={e => setFilterSubject(e.target.value)}
            >
              <option value="">All Subjects</option>
              {subjectOptions.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Table */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
        <TaskTable
          tasks={filtered}
          onEdit={openEdit}
          onDelete={deleteTask}
          onToggle={toggleComplete}
          onAddTask={openAdd}
        />
      </motion.div>

      <TaskModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        onDelete={deleteTask}
        task={editingTask}
      />
    </div>
  )
}
