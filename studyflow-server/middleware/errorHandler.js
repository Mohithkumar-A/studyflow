const logger = require('../utils/logger')

module.exports = (err, req, res, next) => {
  logger.error(`${req.method} ${req.path} — ${err.message}`, { stack: err.stack })
  const status = err.status || err.statusCode || 500
  res.status(status).json({
    error: status === 500 ? 'Internal server error' : (err.message || 'Something went wrong'),
  })
}
