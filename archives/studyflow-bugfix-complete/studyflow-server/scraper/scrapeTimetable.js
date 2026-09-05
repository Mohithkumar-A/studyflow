const cheerio = require('cheerio')
const logger  = require('../utils/logger')

const KNOWN_TIME_SLOTS = [
  '8.30 - 9.20',
  '9.20 - 10.10',
  '10.30 - 11.20',
  '11.20 - 12.10',
  '1.40 - 2.30',
  '2.30 - 3.20',
  '3.30 - 4.20',
]

function scrapeTimetable(html) {
  const $       = cheerio.load(html)
  const results = []
  const days    = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']

  // ── STEP 1: Find the correct table ─────────────────────────────────
  let table = $('table.timetable-table')
  if (!table.length) table = $('table#ContentPlaceHolder1_GridView1')
  if (!table.length) table = $('table.timetable')
  if (!table.length) {
    // Fall back: largest table with >= 6 rows
    table = $('table').filter((i, t) => $(t).find('tr').length >= 6).first()
  }
  if (!table.length) {
    logger.error('[SCRAPER] scrapeTimetable: no table found in HTML')
    return []
  }

  const rows = table.find('tr').toArray()
  if (rows.length < 2) return []

  // ── STEP 2: Extract time slots from header rows ──────────────────────
  // Row 0: Period header (Period | 1 | 2 | ...)
  // Row 1: Time header  (Time   | 8.30-9.20 | ...)
  let timeSlots = []

  // Try row with ClassHour cells first (eCampus specific)
  const classHourCells = $(rows[1]).find('td.ClassHour')
  if (classHourCells.length > 0) {
    classHourCells.each((i, cell) => {
      timeSlots.push($(cell).text().trim())
    })
  }

  // Fallback: read from second header row td/th
  if (timeSlots.length === 0) {
    $(rows[1]).find('td, th').each((i, cell) => {
      if (i === 0) return // skip label column
      const t = $(cell).text().trim()
      if (t) timeSlots.push(t)
    })
  }

  // Last fallback: use known slots
  if (timeSlots.length === 0) timeSlots = [...KNOWN_TIME_SLOTS]
  logger.info(`[SCRAPER] Time slots found: ${timeSlots.length} — ${timeSlots.join(', ')}`)

  // ── STEP 3: Build a 2D grid handling colspan/rowspan ────────────────
  // This is critical for lab blocks that span 2 columns
  const grid = {} // grid[rowIdx][colIdx] = { text, subjectName, isLab, spanCols }

  // Data rows start at index 2 (skip Period + Time header rows)
  // But if only 1 header row, start at index 1
  const dataStartRow = classHourCells.length > 0 ? 2 : 2

  rows.slice(dataStartRow).forEach((row, rowIdx) => {
    let colIdx = 0
    $(row).find('td, th').each((cellOrder, cell) => {
      // Skip already-filled positions from previous rowspan/colspan
      while (grid[rowIdx] && grid[rowIdx][colIdx]) colIdx++

      const colspan = parseInt($(cell).attr('colspan') || '1')
      const rowspan = parseInt($(cell).attr('rowspan') || '1')

      // Extract subject name — prefer tooltip-text span if present
      const tooltipText = $(cell).find('.tooltip-text').text().trim()
      const boldText    = $(cell).find('b').text().trim()
      const rawText     = $(cell).text().trim()

      // Use full subject name from tooltip if available, else raw cell text
      let subjectName = tooltipText || rawText
      // Remove programme prefix like "MSc TCS_2" if it appears
      subjectName = subjectName.replace(/^MSc\s+\S+\s*/i, '').trim()
      // Also strip code if it's in bold and separate
      if (tooltipText && boldText && !tooltipText.includes(boldText)) {
        // We have both code (bold) and name (tooltip) — use name
        subjectName = tooltipText
      }

      // Fill grid for this cell and all spanned positions
      for (let r = 0; r < rowspan; r++) {
        for (let c = 0; c < colspan; c++) {
          if (!grid[rowIdx + r]) grid[rowIdx + r] = {}
          grid[rowIdx + r][colIdx + c] = {
            text:        rawText,
            subjectName: subjectName,
            courseCode:  boldText.replace(/^\s+/, ''),
            isLab:       colspan > 1,
            spanCols:    colspan,
            isPrimary:   r === 0 && c === 0, // only the first cell of a span
          }
        }
      }
      colIdx += colspan
    })
  })

  // ── STEP 4: Extract sessions from grid ──────────────────────────────
  const seen = new Set()

  Object.entries(grid).forEach(([rowIdxStr, cols]) => {
    const rowIdx = parseInt(rowIdxStr)
    const dayName = days[rowIdx]
    if (!dayName) return

    Object.entries(cols).forEach(([colIdxStr, cell]) => {
      const colIdx = parseInt(colIdxStr)
      if (colIdx === 0) return // skip day-label column
      if (!cell.isPrimary) return // skip repeated cells from colspan/rowspan

      const text = cell.subjectName || cell.text
      if (!text || text === '-' || text === '' || text === 'Free') return

      const slotIndex = colIdx - 1
      const timeStr   = timeSlots[slotIndex] || `Period ${colIdx}`

      // Deduplicate: same day+time+subject
      const dedupeKey = `${dayName}-${timeStr}-${text}`
      if (seen.has(dedupeKey)) return
      seen.add(dedupeKey)

      results.push({
        day:        dayName,
        period:     colIdx,
        time:       timeStr,
        subject:    text,
        code:       cell.courseCode || '',
        isLab:      cell.isLab || false,
        classroom:  '',
        faculty:    '',
      })
    })
  })

  // Also extract student info if present on the page
  const studentInfo = {}
  $('div.student-info, .student-details').each((i, div) => {
    const label = $(div).find('label, .student-label').text().toLowerCase()
    const value = $(div).find('b, span.text-muted b').last().text().trim()
    if (label.includes('roll')) studentInfo.rollNo = value
    else if (label.includes('name')) studentInfo.name = value
    else if (label.includes('program')) studentInfo.program = value
    else if (label.includes('sem')) studentInfo.semester = value
  })

  logger.info(`[SCRAPER] Timetable: ${results.length} sessions scraped across ${[...new Set(results.map(r=>r.day))].length} days`)
  return { sessions: results, studentInfo }
}

module.exports = scrapeTimetable
