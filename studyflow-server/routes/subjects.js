const router  = require('express').Router()
const { body }= require('express-validator')
const Subject = require('../models/Subject')
const auth    = require('../middleware/auth')
const validate= require('../middleware/validate')
const { calculateDerived } = require('../utils/gradeCalc')

router.use(auth)

// GET /api/subjects — grouped by semester
router.get('/', async (req, res, next) => {
  try {
    const { semester } = req.query
    const filter = { userId: req.userId }
    if (semester) filter.semester = parseInt(semester)
    const subjects = await Subject.find(filter).sort({ semester: 1, createdAt: 1 })
    res.json({ subjects })
  } catch (err) { next(err) }
})

// POST /api/subjects
router.post('/', [
  body('name').trim().notEmpty().withMessage('Subject name is required'),
  body('credits').isNumeric().withMessage('Credits must be a number'),
], validate, async (req, res, next) => {
  try {
    const marks   = req.body.marks || {}
    const derived = calculateDerived(marks)
    const subject = await Subject.create({ ...req.body, userId: req.userId, marks, derived, source: 'manual' })
    res.status(201).json({ subject })
  } catch (err) { next(err) }
})

// PUT /api/subjects/:id — update marks, recalculate derived
router.put('/:id', async (req, res, next) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, userId: req.userId })
    if (!subject) return res.status(404).json({ error: 'Subject not found' })

    // Merge top-level fields
    const allowed = ['name','credits','faculty','semester','code']
    allowed.forEach(k => { if (req.body[k] !== undefined) subject[k] = req.body[k] })

    // Merge marks and recalculate
    if (req.body.marks) {
      subject.marks = { ...subject.marks.toObject(), ...req.body.marks }
      subject.markModified('marks')
    }
    subject.derived = calculateDerived(subject.marks)
    subject.markModified('derived')
    await subject.save()
    res.json({ subject })
  } catch (err) { next(err) }
})

// PATCH /api/subjects/:id/mark — update a single mark field
router.patch('/:id/mark', async (req, res, next) => {
  try {
    const { field, value } = req.body
    const allowed = ['mid1','mid2','tut1','tut2','project','finalExam']
    if (!allowed.includes(field)) return res.status(400).json({ error: 'Invalid mark field' })

    const subject = await Subject.findOne({ _id: req.params.id, userId: req.userId })
    if (!subject) return res.status(404).json({ error: 'Subject not found' })

    subject.marks[field] = parseFloat(value) || 0
    subject.markModified('marks')
    subject.derived = calculateDerived(subject.marks)
    subject.markModified('derived')
    await subject.save()
    res.json({ subject })
  } catch (err) { next(err) }
})

// DELETE /api/subjects/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const subject = await Subject.findOneAndDelete({ _id: req.params.id, userId: req.userId })
    if (!subject) return res.status(404).json({ error: 'Subject not found' })
    res.json({ message: 'Subject deleted' })
  } catch (err) { next(err) }
})

module.exports = router
