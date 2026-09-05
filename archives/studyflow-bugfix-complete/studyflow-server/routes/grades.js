const router  = require('express').Router()
const Subject = require('../models/Subject')
const auth    = require('../middleware/auth')
const { calculateCGPA, predictCGPA, minimumRequired } = require('../utils/cgpaCalc')

router.use(auth)

// GET /api/grades/cgpa?semester=1
router.get('/cgpa', async (req, res, next) => {
  try {
    const { semester } = req.query
    const filter = { userId: req.userId }
    if (semester) filter.semester = parseInt(semester)
    const subjects = await Subject.find(filter)
    const cgpa     = calculateCGPA(subjects)
    const totalCredits = subjects.reduce((s, sub) => s + parseFloat(sub.credits), 0)
    res.json({ cgpa, totalCredits, subjectCount: subjects.length, semester: semester || 'all' })
  } catch (err) { next(err) }
})

// GET /api/grades/predict?subjectId=X&expectedFinal=Y
router.get('/predict', async (req, res, next) => {
  try {
    const { subjectId, expectedFinal } = req.query
    if (!subjectId || expectedFinal === undefined) {
      return res.status(400).json({ error: 'subjectId and expectedFinal are required' })
    }
    const subjects = await Subject.find({ userId: req.userId })
    const target = subjects.find(s => s._id.toString() === subjectId)
    if (!target) return res.status(404).json({ error: 'Subject not found' })

    const predicted = predictCGPA(subjects, subjectId, parseFloat(expectedFinal))
    const current   = calculateCGPA(subjects)
    res.json({ currentCGPA: current, predictedCGPA: predicted, difference: parseFloat((predicted - current).toFixed(2)) })
  } catch (err) { next(err) }
})

// GET /api/grades/required?subjectId=X&targetGrade=A+
router.get('/required', async (req, res, next) => {
  try {
    const { subjectId, targetGrade } = req.query
    if (!subjectId || !targetGrade) {
      return res.status(400).json({ error: 'subjectId and targetGrade are required' })
    }
    const subject = await Subject.findOne({ _id: subjectId, userId: req.userId })
    if (!subject) return res.status(404).json({ error: 'Subject not found' })

    const required = minimumRequired(subject, targetGrade)
    const feasible = required <= 100
    res.json({ subject: subject.name, targetGrade, requiredFinalMarks: required, feasible, currentTotal: subject.derived?.total || 0 })
  } catch (err) { next(err) }
})

module.exports = router

// Future: GET /api/grades/cgpa/current
router.get('/cgpa/current', (req, res) => {
  res.status(501).json({ message: 'CGPA calculation module coming soon' })
})
