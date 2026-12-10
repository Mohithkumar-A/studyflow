const cheerio = require('cheerio')
const logger  = require('../utils/logger')

function scrapeResults(html) {
  const $         = cheerio.load(html)
  const semesters = []

  $('table').each((tableIdx, table) => {
    const rows = $(table).find('tr').toArray()
    if (rows.length < 2) return

    const headers = []
    $(rows[0]).find('th, td').each((i, cell) => {
      headers.push($(cell).text().trim().toLowerCase())
    })

    // Only process tables that look like result tables
    const isResultTable = headers.some(h =>
      h.includes('grade') || h.includes('credit') || h.includes('subject') ||
      h.includes('gpa') || h.includes('point')
    )
    if (!isResultTable) return

    logger.info(`[SCRAPER] Results table ${tableIdx} headers: ${headers.join(' | ')}`)

    const subjects = []
    rows.slice(1).forEach(row => {
      const cells = $(row).find('td')
      if (cells.length < 3) return
      const getText = (i) => cells[i] ? $(cells[i]).text().trim() : ''

      subjects.push({
        code:        getText(0),
        name:        getText(1),
        credits:     parseFloat(getText(2)) || 0,
        grade:       getText(3) || null,
        gradePoints: parseFloat(getText(4)) || null,
        total:       parseFloat(getText(5)) || null,
      })
    })

    const validSubjects = subjects.filter(s => s.name && s.name.length > 1)
    if (validSubjects.length === 0) return

    const totalCredits = validSubjects.reduce((s, x) => s + x.credits, 0)
    const totalGP      = validSubjects.reduce((s, x) => s + x.credits * (x.gradePoints || 0), 0)
    const semCGPA      = totalCredits > 0 ? parseFloat((totalGP / totalCredits).toFixed(2)) : null

    semesters.push({
      semesterIndex: semesters.length + 1,
      subjects:      validSubjects,
      semCGPA,
      totalCredits,
    })
  })

  const allSubjects    = semesters.flatMap(s => s.subjects)
  const grandCredits   = allSubjects.reduce((s, x) => s + x.credits, 0)
  const grandGP        = allSubjects.reduce((s, x) => s + x.credits * (x.gradePoints || 0), 0)
  const cumulativeCGPA = grandCredits > 0 ? parseFloat((grandGP / grandCredits).toFixed(2)) : null

  logger.info(`[SCRAPER] Results: ${semesters.length} semesters, cumulative CGPA: ${cumulativeCGPA}`)
  return { semesters, cumulativeCGPA }
}

module.exports = scrapeResults
