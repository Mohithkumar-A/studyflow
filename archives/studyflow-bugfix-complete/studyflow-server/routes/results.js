const router        = require('express').Router()
const auth          = require('../middleware/auth')
const SemesterResult= require('../models/SemesterResult')

router.use(auth)

// GET /api/results
router.get('/', async (req, res, next) => {
  try {
    const result = await SemesterResult.findOne({ userId: req.userId })
    if (!result) return res.json({ semesters: [], cumulativeCGPA: null })
    res.json(result)
  } catch (err) { next(err) }
})

// GET /api/results/cgpa
router.get('/cgpa', async (req, res, next) => {
  try {
    const result = await SemesterResult.findOne({ userId: req.userId })
    if (!result) return res.json({ cumulativeCGPA: null, semesterCGPAs: [] })
    res.json({
      cumulativeCGPA: result.cumulativeCGPA,
      semesterCGPAs: result.semesters.map(s => ({
        semester: s.semesterIndex,
        cgpa:     s.semCGPA,
        credits:  s.totalCredits,
      })),
    })
  } catch (err) { next(err) }
})

module.exports = router
