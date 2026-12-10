const router     = require('express').Router()
const { body }   = require('express-validator')
const Distraction= require('../models/Distraction')
const auth       = require('../middleware/auth')
const validate   = require('../middleware/validate')

router.use(auth)

// GET /api/distractions?from=date&to=date
router.get('/', async (req, res, next) => {
  try {
    const { from, to } = req.query
    const filter = { userId: req.userId }
    if (from || to) {
      filter.date = {}
      if (from) filter.date.$gte = new Date(from)
      if (to)   filter.date.$lte = new Date(new Date(to).setHours(23,59,59,999))
    }
    const distractions = await Distraction.find(filter).sort({ date: -1 })
    res.json({ distractions })
  } catch (err) { next(err) }
})

// POST /api/distractions
router.post('/', [
  body('category').notEmpty().withMessage('Category is required'),
  body('minutes').isInt({ min: 1 }).withMessage('Minutes must be a positive integer'),
], validate, async (req, res, next) => {
  try {
    const distraction = await Distraction.create({ ...req.body, userId: req.userId })
    res.status(201).json({ distraction })
  } catch (err) { next(err) }
})

// DELETE /api/distractions/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const d = await Distraction.findOneAndDelete({ _id: req.params.id, userId: req.userId })
    if (!d) return res.status(404).json({ error: 'Entry not found' })
    res.json({ message: 'Deleted' })
  } catch (err) { next(err) }
})

module.exports = router
