const router = require('express').Router()
const { body } = require('express-validator')
const Habit  = require('../models/Habit')
const auth   = require('../middleware/auth')
const validate = require('../middleware/validate')

router.use(auth)

function calcStreak(history) {
  const sorted = [...history].sort((a, b) => new Date(b.date) - new Date(a.date))
  let streak = 0
  const today = new Date().toISOString().slice(0, 10)
  let cursor = today

  for (const entry of sorted) {
    if (entry.date === cursor && entry.completed) {
      streak++
      const d = new Date(cursor)
      d.setDate(d.getDate() - 1)
      cursor = d.toISOString().slice(0, 10)
    } else if (entry.date === cursor && !entry.completed) {
      break
    }
  }
  return streak
}

// GET /api/habits
router.get('/', async (req, res, next) => {
  try {
    const habits = await Habit.find({ userId: req.userId }).sort({ createdAt: 1 })
    res.json({ habits })
  } catch (err) { next(err) }
})

// POST /api/habits
router.post('/', [
  body('name').trim().notEmpty().withMessage('Habit name is required'),
], validate, async (req, res, next) => {
  try {
    const habit = await Habit.create({ ...req.body, userId: req.userId })
    res.status(201).json({ habit })
  } catch (err) { next(err) }
})

// PUT /api/habits/:id
router.put('/:id', async (req, res, next) => {
  try {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      req.body,
      { new: true, runValidators: true }
    )
    if (!habit) return res.status(404).json({ error: 'Habit not found' })
    res.json({ habit })
  } catch (err) { next(err) }
})

// DELETE /api/habits/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const habit = await Habit.findOneAndDelete({ _id: req.params.id, userId: req.userId })
    if (!habit) return res.status(404).json({ error: 'Habit not found' })
    res.json({ message: 'Habit deleted' })
  } catch (err) { next(err) }
})

// PATCH /api/habits/:id/toggle-today — toggle + recalc streak
router.patch('/:id/toggle-today', async (req, res, next) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.userId })
    if (!habit) return res.status(404).json({ error: 'Habit not found' })

    const today = new Date().toISOString().slice(0, 10)
    const idx = habit.completionHistory.findIndex(e => e.date === today)
    if (idx >= 0) {
      habit.completionHistory[idx].completed = !habit.completionHistory[idx].completed
    } else {
      habit.completionHistory.push({ date: today, completed: true })
    }

    habit.streak = calcStreak(habit.completionHistory)
    habit.markModified('completionHistory')
    await habit.save()
    res.json({ habit })
  } catch (err) { next(err) }
})

module.exports = router
