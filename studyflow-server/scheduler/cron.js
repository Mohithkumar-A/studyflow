const cron   = require('node-cron')
const User   = require('../models/User')
const { runFullScrapeWithRetry } = require('../scraper/index')
const logger = require('../utils/logger')

function startScheduler() {
  // Run every 4 hours: '0 */4 * * *'
  const interval = process.env.SCRAPE_INTERVAL_HOURS || 4
  const cronExpr = `0 */${interval} * * *`

  cron.schedule(cronExpr, async () => {
    logger.info('[CRON] Starting scheduled portal scrape for all connected users')
    let success = 0, failed = 0

    try {
      const users = await User.find({ portalConnected: true })
      logger.info(`[CRON] Found ${users.length} connected users to scrape`)

      for (const user of users) {
        try {
          await runFullScrapeWithRetry(user._id)
          success++
          logger.info(`[CRON] Scrape success for user: ${user.email}`)
        } catch (err) {
          failed++
          logger.error(`[CRON] Scrape failed for user: ${user.email} — ${err.message}`)
        }
      }
    } catch (err) {
      logger.error(`[CRON] Scheduler error: ${err.message}`)
    }

    logger.info(`[CRON] Scheduled scrape complete. Success: ${success}, Failed: ${failed}`)
  })

  logger.info(`[CRON] Portal scrape scheduler started — runs every ${interval} hours (cron: ${cronExpr})`)
}

module.exports = { startScheduler }
