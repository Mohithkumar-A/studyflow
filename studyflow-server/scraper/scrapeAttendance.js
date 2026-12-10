const logger = require('../utils/logger')

/**
 * Attendance scraping is disabled per project requirements.
 * Returns empty array — kept for interface compatibility with scraper/index.js
 */
function scrapeAttendance(html) {
  logger.info('[SCRAPER] Attendance scraping disabled — returning empty array')
  return []
}

module.exports = scrapeAttendance
