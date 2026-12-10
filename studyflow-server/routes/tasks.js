const router = require('express').Router()
const { body } = require('express-validator')
const Task   = require('../models/Task')
const auth   = require('../middleware/auth')
const validate = require('../middleware/validate')

// All routes require auth — data isolated to req.userId
router.use(auth)

// GET /api/tasks
router.get('/', async (req, res, next) => {
  try {
    const { subject, completed, from, to } = req.query
    const filter = { userId: req.userId }
    if (subject)   filter.subject = subject
    if (completed !== undefined) filter.completed = completed === 'true'
    if (from || to) {
      filter.date = {}
      if (from) filter.date.$gte = new Date(from)
      if (to)   filter.date.$lte = new Date(to)
    }
    const tasks = await Task.find(filter).sort({ date: 1, createdAt: -1 })
    res.json({ tasks })
  } catch (err) { next(err) }
})

// POST /api/tasks
router.post('/', [
  body('taskName').trim().notEmpty().withMessage('Task name is required'),
], validate, async (req, res, next) => {
  try {
    const task = await Task.create({ ...req.body, userId: req.userId })
    res.status(201).json({ task })
  } catch (err) { next(err) }
})

// PUT /api/tasks/:id
router.put('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      req.body,
      { new: true, runValidators: true }
    )
    if (!task) return res.status(404).json({ error: 'Task not found' })
    res.json({ task })
  } catch (err) { next(err) }
})

// DELETE /api/tasks/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.userId })
    if (!task) return res.status(404).json({ error: 'Task not found' })
    res.json({ message: 'Task deleted' })
  } catch (err) { next(err) }
})

// PATCH /api/tasks/:id/toggle
router.patch('/:id/toggle', async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.userId })
    if (!task) return res.status(404).json({ error: 'Task not found' })
    task.completed = !task.completed
    await task.save()
    res.json({ task })
  } catch (err) { next(err) }
})

module.exports = router
