const cheerio = require('cheerio')
const logger  = require('../utils/logger')

// Exact time slots confirmed from real eCampus HTML
const KNOWN_TIME_SLOTS = [
  '8.30 - 9.20',
  '9.20 - 10.10',
  '10.30 - 11.20',
  '11.20 - 12.10',
  '1.40 - 2.30',
  '2.30 - 3.20',
  '3.30 - 4.20',
]

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function scrapeTimetable(html) {
  const $ = cheerio.load(html)
  const results = []

  // ── STEP 1: Find the timetable table ──────────────────────────────────
  let table = $('table.timetable-table')
  if (!table.length) table = $('table.timetable')
  if (!table.length) table = $('table').filter((i, t) => {
    return $(t).text().includes('Monday') || $(t).text().includes('Tuesday')
  }).first()

  if (!table.length) {
    logger.error('[SCRAPER] scrapeTimetable: timetable table not found')
    return { sessions: [], studentInfo: {} }
  }

  // ── STEP 2: Extract time slots from thead ─────────────────────────────
  let timeSlots = []

  table.find('thead td.ClassHour').each((i, cell) => {
    timeSlots.push($(cell).text().trim())
  })

  if (timeSlots.length === 0) {
    const theadRows = table.find('thead tr').toArray()
    if (theadRows.length >= 2) {
      $(theadRows[1]).find('td, th').each((i, cell) => {
        if (i === 0) return
        const t = $(cell).text().trim()
        if (t && t !== 'Time') timeSlots.push(t)
      })
    }
  }

  if (timeSlots.length === 0) {
    timeSlots = [...KNOWN_TIME_SLOTS]
    logger.warn('[SCRAPER] Using hardcoded time slots as fallback')
  }

  logger.info(`[SCRAPER] Time slots (${timeSlots.length}): ${timeSlots.join(' | ')}`)

  // ── STEP 3: Parse tbody rows ───────────────────────────────────────────
  const tbodyRows = table.find('tbody tr').toArray()

  if (tbodyRows.length === 0) {
    logger.error('[SCRAPER] No tbody rows found in timetable table')
    return { sessions: [], studentInfo: {} }
  }

  logger.info(`[SCRAPER] Found ${tbodyRows.length} day rows in tbody`)

  // ── STEP 4: Build grid handling colspan/rowspan ────────────────────────
  // grid[rowIdx][colIdx] — colIdx 0 = day-name <th>, data starts at colIdx 1
  const grid = {}

  tbodyRows.forEach((row, rowIdx) => {
    if (!grid[rowIdx]) grid[rowIdx] = {}
    let colIdx = 0

    $(row).find('td, th').each((_cellOrder, cell) => {
      while (grid[rowIdx][colIdx] !== undefined) colIdx++

      const colspan = parseInt($(cell).attr('colspan') || '1', 10)
      const rowspan = parseInt($(cell).attr('rowspan') || '1', 10)

      const isDayLabel  = colIdx === 0 || $(cell).is('th')
      const tooltipText = $(cell).find('span.tooltip-text').text().trim()
      const courseCode  = $(cell).find('b').text().trim()
      const rawText     = $(cell).text().trim()
      const subjectName = tooltipText || rawText

      const cellData = {
        subjectName,
        courseCode,
        rawText,
        isDayLabel,
        isLab:    colspan > 1,
        colspan,                  // ← store colspan so Step 5 knows span width
      }

      for (let r = 0; r < rowspan; r++) {
        for (let c = 0; c < colspan; c++) {
          if (!grid[rowIdx + r]) grid[rowIdx + r] = {}
          grid[rowIdx + r][colIdx + c] = {
            ...cellData,
            isPrimary:        r === 0 && c === 0,
            // ── KEY FIX: track which span-offset this cell is ──
            // c === 0 → primary cell, c === 1 → first continuation, etc.
            spanOffset: c,
          }
        }
      }

      colIdx += colspan
    })
  })

  // ── STEP 5: Convert grid → sessions ───────────────────────────────────
  const seen = new Set()

  Object.keys(grid)
    .map(Number)
    .sort((a, b) => a - b)
    .forEach(rowIdx => {
      const cols = grid[rowIdx]

      const dayLabelCell = cols[0]
      if (!dayLabelCell) return

      const rawDayText = dayLabelCell.rawText.trim()
      const dayName = DAYS.find(d =>
        rawDayText.toLowerCase().includes(d.toLowerCase())
      )

      if (!dayName) {
        logger.warn(`[SCRAPER] Skipping unrecognised day row ${rowIdx}: "${rawDayText}"`)
        return
      }

      Object.keys(cols)
        .map(Number)
        .sort((a, b) => a - b)
        .forEach(colIdx => {
          const cell = cols[colIdx]

          // Skip the day-name column
          if (cell.isDayLabel) return
          if (colIdx === 0)    return

          const subject = cell.subjectName
          if (!subject || subject === '-' || subject.trim() === '') return

          // ── KEY FIX ───────────────────────────────────────────────────
          // OLD CODE: `if (!cell.isPrimary) return`
          // This silently dropped every continuation slot of a lab block,
          // leaving a blank cell in the grid for the second period.
          //
          // NEW: emit a session for EVERY spanned slot — both primary and
          // continuation. The continuation session carries isContinuation:true
          // so the frontend can style it differently (dimmed, "cont." label).
          // ──────────────────────────────────────────────────────────────

          const slotIndex = colIdx - 1
          const period    = slotIndex + 1
          const timeStr   = timeSlots[slotIndex] || `Period ${period}`

          const key = `${dayName}|${timeStr}`
          if (seen.has(key)) return
          seen.add(key)

          results.push({
            day:            dayName,
            period,
            time:           timeStr,
            subject,
            code:           cell.courseCode || '',
            isLab:          cell.isLab      || false,
            // isContinuation is true for every spanned slot after the first
            isContinuation: cell.spanOffset > 0,
            classroom:      '',
            faculty:        '',
          })
        })
    })

  // ── STEP 6: Extract student info ──────────────────────────────────────
  const studentInfo = {}
  $('div.student-info').each((i, div) => {
    const label = $(div).find('label.student-label').text().toLowerCase()
    const value = $(div).find('b').last().text().trim()
    if      (label.includes('roll'))    studentInfo.rollNo   = value
    else if (label.includes('name'))    studentInfo.name     = value
    else if (label.includes('program')) studentInfo.program  = value
    else if (label.includes('sem'))     studentInfo.semester = value
  })

  logger.info(
    `[SCRAPER] Timetable scraped: ${results.length} sessions across ` +
    `${[...new Set(results.map(r => r.day))].length} days`
  )

  DAYS.forEach(day => {
    const daySessions = results.filter(r => r.day === day)
    if (daySessions.length > 0) {
      logger.info(
        `[SCRAPER]   ${day}: ` +
        daySessions.map(s =>
          `P${s.period}(${s.time})=${s.subject}${s.isContinuation ? '[cont]' : ''}`
        ).join(', ')
      )
    }
  })

  return { sessions: results, studentInfo }
}

module.exports = scrapeTimetable
