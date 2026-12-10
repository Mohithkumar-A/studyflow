const cheerio = require('cheerio')
const logger  = require('../utils/logger')

/**
 * Parse the Course Plan (subjects) page.
 * Layout: card grid — div.card.courseplan-card
 *   Inside each card:
 *     h5.coursecode  → course code e.g. "23XT21"
 *     h6.coursename  → course name e.g. "DISCRETE STRUCTURES"
 *   No credits shown on this page — default to 3 for theory, 2 for lab
 */
function scrapeSubjects(html) {
  const $       = cheerio.load(html)
  const results = []

  $('div.card.courseplan-card').each((i, card) => {
    const code = $(card).find('h5.coursecode').text().trim()
    const name = $(card).find('h6.coursename').text().trim()

    if (!code && !name) return

    // Determine if lab based on name (contains LAB)
    const isLab   = name.toUpperCase().includes('LAB')
    const credits = isLab ? 2 : 3

    results.push({
      code:    code || '',
      name:    name || code || '',
      credits,
      faculty: '',  // not shown on this page
    })
  })

  logger.info(`[SCRAPER] Subjects: ${results.length} courses scraped`)
  return results
}

module.exports = scrapeSubjects
