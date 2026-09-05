const router    = require('express').Router()
const { body }  = require('express-validator')
const Timetable = require('../models/Timetable')
const auth      = require('../middleware/auth')
const validate  = require('../middleware/validate')

router.use(auth)

// GET /api/timetable — returns both manual + portal sessions
router.get('/', async (req, res, next) => {
  try {
    const sessions = await Timetable.find({ userId: req.userId }).sort({ day: 1, time: 1 })
    res.json({ timetable: sessions })
  } catch (err) { next(err) }
})

// POST /api/timetable — manual only
router.post('/', [
  body('day').notEmpty().withMessage('Day is required'),
  body('time').notEmpty().withMessage('Time is required'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
], validate, async (req, res, next) => {
  try {
    const session = await Timetable.create({ ...req.body, userId: req.userId, source: 'manual' })
    res.status(201).json({ session })
  } catch (err) { next(err) }
})

// PUT /api/timetable/:id — manual only
router.put('/:id', async (req, res, next) => {
  try {
    const session = await Timetable.findOne({ _id: req.params.id, userId: req.userId })
    if (!session) return res.status(404).json({ error: 'Session not found' })
    if (session.source === 'portal') return res.status(403).json({ error: 'Portal sessions cannot be edited' })
    Object.assign(session, req.body)
    await session.save()
    res.json({ session })
  } catch (err) { next(err) }
})

// DELETE /api/timetable/:id — manual only
router.delete('/:id', async (req, res, next) => {
  try {
    const session = await Timetable.findOne({ _id: req.params.id, userId: req.userId })
    if (!session) return res.status(404).json({ error: 'Session not found' })
    if (session.source === 'portal') return res.status(403).json({ error: 'Portal sessions cannot be deleted' })
    await session.deleteOne()
    res.json({ message: 'Session deleted' })
  } catch (err) { next(err) }
})

module.exports = router
