const router       = require('express').Router()
const { body }     = require('express-validator')
const ExamCountdown= require('../models/ExamCountdown')
const auth         = require('../middleware/auth')
const validate     = require('../middleware/validate')

router.use(auth)

// GET /api/exams — sorted by examDate ascending
router.get('/', async (req, res, next) => {
  try {
    const exams = await ExamCountdown.find({ userId: req.userId }).sort({ examDate: 1 })
    res.json({ exams })
  } catch (err) { next(err) }
})

// POST /api/exams
router.post('/', [
  body('examName').trim().notEmpty().withMessage('Exam name is required'),
], validate, async (req, res, next) => {
  try {
    // Accept both 'date' (frontend) and 'examDate' (spec)
    const examDate = req.body.examDate || req.body.date
    if (!examDate) return res.status(400).json({ error: 'Valid exam date is required' })
    const exam = await ExamCountdown.create({ ...req.body, examDate, userId: req.userId, source: 'manual' })
    res.status(201).json({ exam })
  } catch (err) { next(err) }
})

// PUT /api/exams/:id
router.put('/:id', async (req, res, next) => {
  try {
    const exam = await ExamCountdown.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      req.body,
      { new: true, runValidators: true }
    )
    if (!exam) return res.status(404).json({ error: 'Exam not found' })
    res.json({ exam })
  } catch (err) { next(err) }
})

// DELETE /api/exams/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const exam = await ExamCountdown.findOneAndDelete({ _id: req.params.id, userId: req.userId })
    if (!exam) return res.status(404).json({ error: 'Exam not found' })
    res.json({ message: 'Exam deleted' })
  } catch (err) { next(err) }
})

module.exports = router
