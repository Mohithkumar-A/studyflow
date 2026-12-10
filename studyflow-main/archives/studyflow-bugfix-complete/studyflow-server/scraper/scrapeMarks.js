const cheerio = require('cheerio')
const logger  = require('../utils/logger')

function parseMarkValue(raw) {
  if (raw === null || raw === undefined) return null
  const cleaned = String(raw).trim()
  if (cleaned === '' || cleaned === '-' || cleaned === '*' || cleaned === 'N/A') return null
  const num = parseFloat(cleaned)
  return isNaN(num) ? null : num
}

function buildColumnMap(headers) {
  // Map of partial header text → internal field name
  const fieldMap = {
    'course code': 'code', 'code': 'code',
    'course title': 'subject', 'subject': 'subject', 'course name': 'subject',
    'ca1': 'ca1', 'ca 1': 'ca1', 't1': 'ca1', 'lt1': 'ca1',
    'ca2': 'ca2', 'ca 2': 'ca2', 't2': 'ca2', 'lt2': 'ca2',
    'assignment': 'assignment', 'assign': 'assignment',
    'tutorial 1': 'tut1', 'tut1': 'tut1', 'tut 1': 'tut1',
    'tutorial 2': 'tut2', 'tut2': 'tut2', 'tut 2': 'tut2',
    'presentation': 'presentation', 'seminar': 'presentation',
    'ap': 'attendance_points',
    'mp/t 1': 'mp_t1', 'mp/t1': 'mp_t1',
    'mp/t 2': 'mp_t2', 'mp/t2': 'mp_t2',
    'total': 'internalTotal', 'internal total': 'internalTotal',
    'conv. total': 'convertedTotal', 'conv total': 'convertedTotal',
    'remarks': 'remarks', 'note': 'remarks', 'status': 'remarks',
  }

  const colIndex = {}
  headers.forEach((header, idx) => {
    const h = header.toLowerCase().trim()
    for (const [key, field] of Object.entries(fieldMap)) {
      if (h.includes(key) || h === key) {
        if (!colIndex[field]) colIndex[field] = idx
      }
    }
  })
  return colIndex
}

function scrapeMarks(html) {
  const $       = cheerio.load(html)
  const results = []

  const tables = $('table.table-bordered, table.table-striped, table')
    .filter((i, t) => $(t).find('tr').length >= 2)
    .toArray()

  if (tables.length === 0) {
    logger.warn('[SCRAPER] scrapeMarks: no tables found')
    return []
  }

  tables.forEach((table, tableIdx) => {
    const rows = $(table).find('tr').toArray()
    if (rows.length < 2) return

    // ── Collect all header rows (some tables have 2 header rows) ───────
    const allHeaders = []
    $(rows[0]).find('th, td').each((i, cell) => {
      allHeaders.push($(cell).text().trim().toLowerCase())
    })

    // Log headers for diagnosis
    logger.info(`[SCRAPER] Table ${tableIdx} headers: ${allHeaders.join(' | ')}`)

    // Skip tables that don't look like marks tables
    const isMarksTable = allHeaders.some(h =>
      h.includes('course') || h.includes('subject') || h.includes('code') ||
      h.includes('ca') || h.includes('mark') || h.includes('tut') || h.includes('lt')
    )
    if (!isMarksTable) return

    const colIndex = buildColumnMap(allHeaders)
    logger.info(`[SCRAPER] Table ${tableIdx} column map: ${JSON.stringify(colIndex)}`)

    // Determine table type from headers (lab vs theory)
    const isLab = allHeaders.some(h => h.includes('lt1') || h.includes('lt2') || h.includes('lt '))

    // Data rows (skip header rows)
    const dataStartRow = 1
    $(table).find('tr').toArray().slice(dataStartRow).forEach((row, rowIdx) => {
      const cells = $(row).find('td')
      if (cells.length < 2) return

      const getCellText = (fieldName) => {
        const idx = colIndex[fieldName]
        if (idx === undefined || idx === null) return null
        const cell = cells[idx]
        if (!cell) return null
        const text = $(cell).text().trim()
        return text === '' || text === '-' ? null : text
      }

      // Subject identification: either 'subject' or 'code' + 'subject' columns
      const subjectText = getCellText('subject')
      const codeText    = getCellText('code')

      // Skip rows with no identifying info
      if (!subjectText && !codeText) return

      // Skip header-repeat rows (cells that contain header-like text)
      if (subjectText && (
        subjectText.toLowerCase().includes('course') ||
        subjectText.toLowerCase() === 'subject' ||
        subjectText.toLowerCase() === 'title'
      )) return

      const entry = {
        subject:       subjectText || codeText || `Subject ${tableIdx}-${rowIdx}`,
        code:          codeText || '',
        type:          isLab ? 'lab' : 'theory',
        // CA marks mapped to our standard field names
        ca1:           parseMarkValue(getCellText('ca1')),
        ca2:           parseMarkValue(getCellText('ca2')),
        // Aliases for mid1/mid2 (used by gradeCalc)
        mid1:          parseMarkValue(getCellText('ca1')),
        mid2:          parseMarkValue(getCellText('ca2')),
        // Additional fields
        assignment:    parseMarkValue(getCellText('assignment')),
        tut1:          parseMarkValue(getCellText('tut1')),
        tut2:          parseMarkValue(getCellText('tut2')),
        presentation:  parseMarkValue(getCellText('presentation')),
        internalTotal: parseMarkValue(getCellText('internalTotal')),
        convertedTotal:parseMarkValue(getCellText('convertedTotal')),
        remarks:       getCellText('remarks'),
      }

      // Fill mid1/mid2 from internalTotal split if ca1/ca2 missing
      if (entry.mid1 === null && entry.internalTotal !== null) {
        entry.mid1 = entry.internalTotal
      }

      results.push(entry)
    })
  })

  logger.info(`[SCRAPER] Marks: ${results.length} subject rows parsed`)
  return results
}

module.exports = scrapeMarks
