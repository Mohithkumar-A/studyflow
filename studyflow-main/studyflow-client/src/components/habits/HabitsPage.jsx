import { useState } from 'react'
import { motion } from 'framer-motion'
import { PlusIcon } from '@heroicons/react/24/outline'
import { useHabits } from '../../hooks/useHabits'
import HabitCard from './HabitCard'
import HabitModal from './HabitModal'
import Button from '../ui/Button'
import EmptyState from '../ui/EmptyState'
import toast from 'react-hot-toast'

export default function HabitsPage() {
  // Single useHabits instance — owns all state for this page
  const { habits, addHabit, editHabit, deleteHabit, toggleToday, isCompletedToday } = useHabits()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const todayDone  = habits.filter(h => isCompletedToday(h)).length
  const totalStreak= habits.reduce((sum, h) => sum + (h.streak || 0), 0)

  const handleSave = (data) => {
    if (editing) {
      editHabit(editing.id, data)
      toast.success('Habit updated')
    } else {
      addHabit(data)
      toast.success('Habit added!')
    }
    setEditing(null)
    setModalOpen(false)
  }

  const handleDelete = (id) => {
    deleteHabit(id)
    toast.success('Habit deleted')
    setModalOpen(false)
    setEditing(null)
  }

  const openEdit = (habit) => { setEditing(habit); setModalOpen(true) }
  const openAdd  = () => { setEditing(null); setModalOpen(true) }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Habit Tracker</h1>
          <p className="text-sm text-gray-400 mt-0.5">Build consistency, one day at a time</p>
        </div>
        <Button variant="primary" onClick={openAdd}>
          <PlusIcon className="h-4 w-4" />
          Add Habit
        </Button>
      </div>

      {/* Summary row */}
      {habits.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 gap-4 sm:grid-cols-3"
        >
          <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
            <p className="text-xs text-gray-500 mb-1">Done Today</p>
            <p className="font-display text-2xl font-bold text-white">
              {todayDone}<span className="text-gray-500 text-base">/{habits.length}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
            <p className="text-xs text-gray-500 mb-1">Total Streak Days</p>
            <p className="font-display text-2xl font-bold text-orange-400">🔥 {totalStreak}</p>
          </div>
          <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4 sm:col-span-1 col-span-2">
            <p className="text-xs text-gray-500 mb-1">Completion Rate</p>
            <p className="font-display text-2xl font-bold text-green-400">
              {habits.length > 0 ? Math.round((todayDone / habits.length) * 100) : 0}%
            </p>
          </div>
        </motion.div>
      )}

      {/* Habits grid */}
      {habits.length === 0 ? (
        <EmptyState
          icon="🌱"
          message="No habits yet"
          description="Start building your daily routine. Small habits compound into big results."
          buttonLabel="Add Your First Habit"
          onButtonClick={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {habits.map((habit, i) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              index={i}
              onEdit={openEdit}
              onDelete={handleDelete}
              onToggle={toggleToday} 
            />
          ))}
        </div>
      )}

      <HabitModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditing(null) }}
        onSave={handleSave}
        onDelete={handleDelete}
        habit={editing}
      />
    </div>
  )
}
