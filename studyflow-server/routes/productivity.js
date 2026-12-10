const router         = require('express').Router()
const { body }       = require('express-validator')
const ProductivityLog= require('../models/ProductivityLog')
const Task           = require('../models/Task')
const Habit          = require('../models/Habit')
const auth           = require('../middleware/auth')
const validate       = require('../middleware/validate')

router.use(auth)

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function computeScore(tasks, habits, studyHoursToday = 0) {
  const today = todayStr()
  const todayTasks = tasks.filter(t => t.date && t.date.toISOString().slice(0, 10) === today)
  const tasksScore = todayTasks.length > 0
    ? Math.min(100, (todayTasks.filter(t => t.completed).length / todayTasks.length) * 100)
    : 0

  const habitsScore = habits.length > 0
    ? Math.min(100, (habits.filter(h => {
        return h.completionHistory?.find(e => e.date === today && e.completed)
      }).length / habits.length) * 100)
    : 0

  const studyScore = Math.min(parseFloat(studyHoursToday) / 5, 1) * 100
  const total = (tasksScore * 0.40) + (habitsScore * 0.30) + (studyScore * 0.30)

  return {
    tasksScore:  Math.round(tasksScore),
    habitsScore: Math.round(habitsScore),
    studyScore:  Math.round(studyScore),
    totalScore:  Math.round(total),
  }
}

// GET /api/productivity/today
router.get('/today', async (req, res, next) => {
  try {
    const [tasks, habits] = await Promise.all([
      Task.find({ userId: req.userId }),
      Habit.find({ userId: req.userId }),
    ])
    const score = computeScore(tasks, habits, req.query.studyHours || 0)
    res.json({ date: todayStr(), ...score })
  } catch (err) { next(err) }
})

// GET /api/productivity/history — last 14 days
router.get('/history', async (req, res, next) => {
  try {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 14)
    const logs = await ProductivityLog.find({
      userId: req.userId,
      date: { $gte: cutoff.toISOString().slice(0, 10) },
    }).sort({ date: 1 })
    res.json({ history: logs })
  } catch (err) { next(err) }
})

// POST /api/productivity/log — save today's computed score
router.post('/log', [
  body('totalScore').isNumeric().withMessage('totalScore is required'),
], validate, async (req, res, next) => {
  try {
    const { tasksScore, habitsScore, studyScore, totalScore } = req.body
    const log = await ProductivityLog.findOneAndUpdate(
      { userId: req.userId, date: todayStr() },
      { userId: req.userId, date: todayStr(), tasksScore, habitsScore, studyScore, totalScore },
      { upsert: true, new: true }
    )
    res.json({ log })
  } catch (err) { next(err) }
})

module.exports = router
