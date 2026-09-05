const router       = require('express').Router()
const rateLimit    = require('express-rate-limit')
const { body }     = require('express-validator')
const auth         = require('../middleware/auth')
const validate     = require('../middleware/validate')
const { encrypt }  = require('../utils/encrypt')
const PortalSession= require('../models/PortalSession')
const ScrapedData  = require('../models/ScrapedData')
const Timetable    = require('../models/Timetable')
const ExamCountdown= require('../models/ExamCountdown')
const Subject      = require('../models/Subject')
const User         = require('../models/User')
const { runFullScrapeWithRetry } = require('../scraper/index')
const logger       = require('../utils/logger')

const portalLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 15,
  message: { error: 'Too many portal requests. Please wait 10 minutes.' },
})

router.use(auth)

// POST /api/portal/connect
router.post('/connect', portalLimiter, [
  body('username').trim().notEmpty().withMessage('eCampus username is required'),
  body('password').notEmpty().withMessage('eCampus password is required'),
], validate, async (req, res, next) => {
  try {
    const { username, password } = req.body
    logger.info(`[PORTAL] Connect attempt for userId: ${req.userId}`)

    // Encrypt credentials before storing
    const encryptedUsername = encrypt(username)
    const encryptedPassword = encrypt(password)

    // Save/update PortalSession
    await PortalSession.findOneAndUpdate(
      { userId: req.userId },
      {
        userId: req.userId,
        encryptedUsername,
        encryptedPassword,
        sessionCookie: null,
        lastLoginAt: null,
      },
      { upsert: true, new: true }
    )

    // Set user as portal connected
    await User.findByIdAndUpdate(req.userId, { portalConnected: true })

    // Run full scrape — this validates credentials too
    const data = await runFullScrapeWithRetry(req.userId)

    const scraped = await ScrapedData.findOne({ userId: req.userId })
    logger.info(`[PORTAL] Connect success for userId: ${req.userId}`)

    res.json({
      message: 'Portal connected successfully',
      lastSynced: scraped?.lastSynced,
      summary: {
        subjects:      data.subjects?.length || 0,
        timetable:     data.timetable?.length || 0,
        caMarks:       data.caMarks?.length || 0,
        examTimetable: data.examTimetable?.length || 0,
      },
    })
  } catch (err) {
    logger.error(`[PORTAL] Connect failed for userId ${req.userId}: ${err.message}`)
    // Clean up if login failed
    await PortalSession.deleteOne({ userId: req.userId })
    await User.findByIdAndUpdate(req.userId, { portalConnected: false })
    res.status(400).json({ error: 'eCampus login failed. Check your username and password.' })
  }
})

// DELETE /api/portal/disconnect
router.delete('/disconnect', async (req, res, next) => {
  try {
    await Promise.all([
      PortalSession.deleteOne({ userId: req.userId }),
      ScrapedData.deleteOne({ userId: req.userId }),
      Timetable.deleteMany({ userId: req.userId, source: 'portal' }),
      ExamCountdown.deleteMany({ userId: req.userId, source: 'portal' }),
      User.findByIdAndUpdate(req.userId, { portalConnected: false }),
    ])
    logger.info(`[PORTAL] Disconnected userId: ${req.userId}`)
    res.json({ message: 'Portal disconnected successfully' })
  } catch (err) { next(err) }
})

// GET /api/portal/sync — manual re-scrape
router.get('/sync', portalLimiter, async (req, res, next) => {
  try {
    const session = await PortalSession.findOne({ userId: req.userId })
    if (!session) return res.status(400).json({ error: 'Portal not connected' })

    logger.info(`[PORTAL] Manual sync for userId: ${req.userId}`)
    const data    = await runFullScrapeWithRetry(req.userId)
    const scraped = await ScrapedData.findOne({ userId: req.userId })

    res.json({
      lastSynced: scraped?.lastSynced,
      summary: {
        subjects:      data.subjects?.length || 0,
        timetable:     data.timetable?.length || 0,
        caMarks:       data.caMarks?.length || 0,
        examTimetable: data.examTimetable?.length || 0,
      },
    })
  } catch (err) {
    logger.error(`[PORTAL] Sync failed for userId ${req.userId}: ${err.message}`)
    res.status(500).json({ error: 'Sync failed. Your portal session may have expired.' })
  }
})

// GET /api/portal/status
router.get('/status', async (req, res, next) => {
  try {
    const [session, scraped] = await Promise.all([
      PortalSession.findOne({ userId: req.userId }),
      ScrapedData.findOne({ userId: req.userId }),
    ])
    res.json({
      isConnected:   !!session,
      lastSynced:    scraped?.lastSynced || null,
      syncStatus:    scraped?.syncStatus || 'idle',
      recordCounts: {
        caMarks:       scraped?.caMarks?.length || 0,
        timetable:     scraped?.timetable?.length || 0,
        subjects:      scraped?.subjects?.length || 0,
        examTimetable: scraped?.examTimetable?.length || 0,
      },
    })
  } catch (err) { next(err) }
})

// GET /api/portal/attendance — returns empty (disabled)
router.get('/attendance', async (req, res, next) => {
  try {
    const scraped = await ScrapedData.findOne({ userId: req.userId })
    res.json({ attendance: scraped?.attendance || [] })
  } catch (err) { next(err) }
})

// GET /api/portal/marks
router.get('/marks', async (req, res, next) => {
  try {
    const scraped = await ScrapedData.findOne({ userId: req.userId })
    if (!scraped) return res.status(404).json({ error: 'No portal data. Please sync first.' })
    res.json({ caMarks: scraped.caMarks || [] })
  } catch (err) { next(err) }
})

// GET /api/portal/timetable
router.get('/timetable', async (req, res, next) => {
  try {
    const scraped = await ScrapedData.findOne({ userId: req.userId })
    if (!scraped) return res.status(404).json({ error: 'No portal data. Please sync first.' })
    res.json({ timetable: scraped.timetable || [] })
  } catch (err) { next(err) }
})

// GET /api/portal/subjects
router.get('/subjects', async (req, res, next) => {
  try {
    const scraped = await ScrapedData.findOne({ userId: req.userId })
    if (!scraped) return res.status(404).json({ error: 'No portal data. Please sync first.' })
    res.json({ subjects: scraped.subjects || [] })
  } catch (err) { next(err) }
})

// GET /api/portal/examtimetable
router.get('/examtimetable', async (req, res, next) => {
  try {
    const scraped = await ScrapedData.findOne({ userId: req.userId })
    if (!scraped) return res.status(404).json({ error: 'No portal data. Please sync first.' })
    res.json({ examTimetable: scraped.examTimetable || [] })
  } catch (err) { next(err) }
})

// GET /api/portal/synchistory
router.get('/synchistory', async (req, res, next) => {
  try {
    const scraped = await ScrapedData.findOne({ userId: req.userId })
    res.json({ syncHistory: scraped?.syncHistory || [] })
  } catch (err) { next(err) }
})

module.exports = router
