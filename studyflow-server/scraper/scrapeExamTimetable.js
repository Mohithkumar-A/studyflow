const cheerio = require('cheerio')
const logger  = require('../utils/logger')

/**
 * Parse the CA Test Timetable page.
 * Layout: card grid — div.card.Test-card
 *   Inside each card body (div.Test-body):
 *     <p><span class="side-titles">Course Code</span>...23XT21</p>
 *     <p><span class="side-titles">Course Name</span>...DISCRETE STRUCTURES</p>
 *     <p><span class="side-titles">Test Date</span>...09/APR/26</p>
 *     <p><span class="side-titles">Slot No</span>...P1</p>
 *     <p><span class="side-titles">Session</span>...8.30 AM - 10.00 AM</p>
 *   Card footer: div.card-footer → "26 Days Left"
 */
function scrapeExamTimetable(html) {
  const $       = cheerio.load(html)
  const results = []

  // Get the test number heading e.g. "Test 2"
  const testHeading = $('div.card-title h5, h4, h3').filter((i, el) => {
    return $(el).text().includes('Test')
  }).first().text().trim() || 'CA Test'

  $('div.card.Test-card').each((i, card) => {
    const body    = $(card).find('div.card-body, div.Test-body')
    const getData = (label) => {
      let value = ''
      body.find('p').each((j, p) => {
        const titleEl = $(p).find('span.side-titles')
        if (titleEl.text().toLowerCase().includes(label.toLowerCase())) {
          // Value is in span.sol, after the colon span
          const sol = $(p).find('span.sol')
          // Remove the ":" and space spans, get remaining text
          value = sol.clone()
            .children('span.me-2, span.space')
            .remove()
            .end()
            .text()
            .trim()
          // Also try getting text directly
          if (!value) {
            const fullText = sol.text().replace(':', '').trim()
            value = fullText
          }
        }
      })
      return value
    }

    const code     = getData('Course Code')
    const name     = getData('Course Name')
    const dateStr  = getData('Test Date')
    const slotNo   = getData('Slot No')
    const session  = getData('Session')

    // Days left from footer
    const footerText = $(card).find('.card-footer').text().trim()
    const daysMatch  = footerText.match(/(\d+)\s*Days?\s*Left/i)
    const daysLeft   = daysMatch ? parseInt(daysMatch[1]) : null

    if (!code && !name) return

    // Parse date e.g. "09/APR/26" → "2026-04-09"
    const parsedDate = parseEcampusDate(dateStr)

    results.push({
      examName: `${testHeading} — ${name}`,
      subject:  name,
      code:     code || '',
      date:     parsedDate || dateStr,
      time:     session || '',
      slotNo:   slotNo || '',
      venue:    '',
      daysLeft: daysLeft || 0,
    })
  })

  logger.info(`[SCRAPER] Exam timetable: ${results.length} exams scraped`)
  return results
}

/**
 * Parse "09/APR/26" → "2026-04-09"
 */
function parseEcampusDate(dateStr) {
  if (!dateStr) return null
  const MONTHS = {
    JAN:'01', FEB:'02', MAR:'03', APR:'04', MAY:'05', JUN:'06',
    JUL:'07', AUG:'08', SEP:'09', OCT:'10', NOV:'11', DEC:'12',
  }
  // Format: DD/MMM/YY  e.g. 09/APR/26
  const match = dateStr.match(/(\d{1,2})\/([A-Za-z]{3})\/(\d{2,4})/)
  if (!match) return null
  const day   = match[1].padStart(2, '0')
  const month = MONTHS[match[2].toUpperCase()] || '01'
  const yr    = match[3].length === 2 ? `20${match[3]}` : match[3]
  return `${yr}-${month}-${day}`
}

module.exports = scrapeExamTimetable
