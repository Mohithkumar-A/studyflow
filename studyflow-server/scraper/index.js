const { login, isSessionExpired } = require('./portalAuth')
const scrapeMarks         = require('./scrapeMarks')
const scrapeTimetable     = require('./scrapeTimetable')
const scrapeSubjects      = require('./scrapeSubjects')
const scrapeExamTimetable = require('./scrapeExamTimetable')
const scrapeAttendance    = require('./scrapeAttendance')
const scrapeResults       = require('./scrapeResults')
const { decrypt }         = require('../utils/encrypt')
const PortalSession       = require('../models/PortalSession')
const ScrapedData         = require('../models/ScrapedData')
const Subject             = require('../models/Subject')
const Timetable           = require('../models/Timetable')
const ExamCountdown       = require('../models/ExamCountdown')
const SemesterResult      = require('../models/SemesterResult')
const logger              = require('../utils/logger')
const { calculateDerived }= require('../utils/gradeCalc')

const BASE = process.env.ECAMPUS_BASE_URL || 'https://ecampus.psgtech.ac.in'

// Exact URLs confirmed from URL.txt
const URLS = {
  timetable:    `${BASE}/studzone/Attendance/TimeTable`,
  marks:        `${BASE}/studzone/ContinuousAssessment/CAMarksView`,
  subjects:     `${BASE}/studzone/Attendance/courseplan`,
  examTimetable:`${BASE}/studzone/ContinuousAssessment/CATestTimeTable`,
}

/**
 * Run the full scrape for a user.
 * Fetches all pages in parallel, parses, saves to DB.
 */
async function runFullScrape(userId) {
  logger.info(`[SCRAPER] Starting full scrape for userId: ${userId}`)

  // 1. Load credentials from DB
  const session = await PortalSession.findOne({ userId })
  if (!session) throw new Error('No portal session found for user')

  const username = decrypt(session.encryptedUsername)
  const password = decrypt(session.encryptedPassword)

  // 2. Login and get authenticated client
  const { client, sessionCookie } = await login(username, password)

  // 3. Update session cookie
  session.sessionCookie = sessionCookie
  session.lastLoginAt   = new Date()
  await session.save()

  logger.info(`[SCRAPER] Login successful. Fetching all pages in parallel...`)

  // 4. Fetch ALL pages in PARALLEL for maximum speed
  const [marksHtml, ttResult, subjHtml, examHtml, resultsHtml] = await Promise.all([
    client.get(URLS.marks).then(r => r.data).catch(e => { logger.error(`[SCRAPER] marks fetch failed: ${e.message}`); return '' }),
    client.get(URLS.timetable).then(r => r.data).catch(e => { logger.error(`[SCRAPER] timetable fetch failed: ${e.message}`); return '' }),
    client.get(URLS.subjects).then(r => r.data).catch(e => { logger.error(`[SCRAPER] subjects fetch failed: ${e.message}`); return '' }),
    client.get(URLS.examTimetable).then(r => r.data).catch(e => { logger.error(`[SCRAPER] examTimetable fetch failed: ${e.message}`); return '' }),
    client.get(`${BASE}/studzone/StudentResult.aspx`).then(r => r.data).catch(() => ''),
  ])

  // 5. Parse each page
  const caMarks      = scrapeMarks(marksHtml)
  const ttData       = scrapeTimetable(ttResult)
  const timetable    = ttData.sessions || []
  const studentInfo  = ttData.studentInfo || {}
  const subjects     = scrapeSubjects(subjHtml)
  const examTimetable= scrapeExamTimetable(examHtml)
  const attendance   = scrapeAttendance('')

  logger.info(`[SCRAPER] Parsed: marks=${caMarks.length}, timetable=${timetable.length}, subjects=${subjects.length}, exams=${examTimetable.length}`)

  // 6. Upsert ScrapedData cache
  await ScrapedData.findOneAndUpdate(
    { userId },
    {
      userId,
      lastSynced:  new Date(),
      syncStatus:  'success',
      attendance,
      caMarks,
      timetable,
      subjects,
      examTimetable,
      studentInfo,
      $push: {
        syncHistory: {
          $each: [{
            timestamp:     new Date(),
            status:        'success',
            message:       'Full scrape completed',
            recordsFetched: caMarks.length + timetable.length + subjects.length + examTimetable.length,
          }],
          $slice: -10,
        },
      },
    },
    { upsert: true, new: true }
  )

  // 7. Sync timetable sessions into Timetable collection
  await Timetable.deleteMany({ userId, source: 'portal' })
  if (timetable.length > 0) {
    await Timetable.insertMany(
      timetable.map(t => ({
        userId,
        day:            t.day,
        period:         t.period,
        time:           t.time,
        subject:        t.subject,
        code:           t.code           || '',
        classroom:      t.classroom      || '',
        isLab:          t.isLab          || false,
        isContinuation: t.isContinuation || false,
        source:         'portal',
      }))
    )
    logger.info(`[SCRAPER] Synced ${timetable.length} timetable sessions to DB`)
  }

  // 8. Sync subjects into Subject collection (upsert by code)
  for (const s of subjects) {
    await Subject.findOneAndUpdate(
      { userId, code: s.code },
      {
        $setOnInsert: { userId, source: 'portal', marks: { mid1:0, mid2:0, tut1:0, tut2:0, project:0, finalExam:0 } },
        $set: { name: s.name, credits: s.credits, faculty: s.faculty || '', code: s.code },
      },
      { upsert: true }
    )
  }
  logger.info(`[SCRAPER] Synced ${subjects.length} subjects to DB`)

  // 9. Sync CA marks into Subject.marks
  for (const m of caMarks) {
    const update = { 'marks.mid1': m.mid1 }
    if (m.mid2 > 0) update['marks.mid2'] = m.mid2

    const updated = await Subject.findOneAndUpdate(
      { userId, $or: [{ code: m.code }, { name: m.subject }] },
      { $set: update },
      { new: true }
    )
    if (updated) {
      // Recalculate derived values after marks update
      updated.derived = calculateDerived(updated.marks)
      updated.markModified('derived')
      await updated.save()
    }
  }
  logger.info(`[SCRAPER] Synced ${caMarks.length} CA marks into subjects`)

  // 10. Auto-create ExamCountdown entries from exam timetable
  for (const exam of examTimetable) {
    if (!exam.date) continue
    await ExamCountdown.findOneAndUpdate(
      { userId, subject: exam.subject, source: 'portal' },
      {
        $set: {
          userId,
          examName: exam.examName,
          subject:  exam.subject,
          examDate: new Date(exam.date),
          time:     exam.time || '',
          venue:    exam.venue || '',
          source:   'portal',
        },
      },
      { upsert: true }
    )
  }
  logger.info(`[SCRAPER] Auto-created ${examTimetable.length} exam countdown entries`)

  // 11. Parse and save semester results
  if (resultsHtml) {
    try {
      const resultsData = scrapeResults(resultsHtml)
      if (resultsData.semesters && resultsData.semesters.length > 0) {
        await SemesterResult.findOneAndUpdate(
          { userId },
          { userId, scrapedAt: new Date(), ...resultsData },
          { upsert: true }
        )
        logger.info(`[SCRAPER] Results: saved ${resultsData.semesters.length} semesters, CGPA=${resultsData.cumulativeCGPA}`)
      }
    } catch (err) {
      logger.warn(`[SCRAPER] Results scrape failed (page may not exist): ${err.message}`)
    }
  }

  return { caMarks, timetable, subjects, examTimetable, studentInfo }
}

/**
 * runFullScrape with session expiry retry (max 1 retry)
 */
async function runFullScrapeWithRetry(userId, retryCount = 0) {
  try {
    return await runFullScrape(userId)
  } catch (err) {
    const isSessionErr = err.message.includes('session') ||
                         err.message.includes('Login') ||
                         err.message.includes('credentials')
    if (isSessionErr && retryCount < 1) {
      logger.warn(`[SCRAPER] Session error, clearing cookie and retrying... (${err.message})`)
      await PortalSession.findOneAndUpdate({ userId }, { sessionCookie: null })
      return runFullScrapeWithRetry(userId, retryCount + 1)
    }
    logger.error(`[SCRAPER] Full scrape failed for userId ${userId}: ${err.message}`)

    // Mark sync as error in DB
    await ScrapedData.findOneAndUpdate(
      { userId },
      {
        syncStatus: 'error',
        $push: {
          syncHistory: {
            $each: [{
              timestamp:     new Date(),
              status:        'error',
              message:       err.message,
              recordsFetched: 0,
            }],
            $slice: -10,
          },
        },
      },
      { upsert: true }
    )
    throw err
  }
}

module.exports = { runFullScrape, runFullScrapeWithRetry }
