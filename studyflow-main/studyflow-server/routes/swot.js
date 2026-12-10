const router = require('express').Router()
const auth   = require('../middleware/auth')

router.get('/', auth, (req, res) => {
  res.status(501).json({ message: 'SWOT analysis module coming soon' })
})

module.exports = router
