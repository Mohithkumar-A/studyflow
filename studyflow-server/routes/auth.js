const router    = require('express').Router()
const bcrypt    = require('bcryptjs')
const jwt       = require('jsonwebtoken')
const rateLimit = require('express-rate-limit')
const { body }  = require('express-validator')
const User      = require('../models/User')
const auth      = require('../middleware/auth')
const validate  = require('../middleware/validate')
const logger    = require('../utils/logger')

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { error: 'Too many attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
})

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' })
}

// POST /api/auth/signup
router.post('/signup', authLimiter, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Invalid email address'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
], validate, async (req, res, next) => {
  try {
    const { name, email, password } = req.body
    const existing = await User.findOne({ email })
    if (existing) return res.status(400).json({ error: 'Email already registered' })

    const passwordHash = await bcrypt.hash(password, 10)
    const user = await User.create({ name, email, passwordHash })
    const token = signToken(user._id)

    logger.info(`New user registered: ${email}`)
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } })
  } catch (err) { next(err) }
})

// POST /api/auth/login
router.post('/login', authLimiter, [
  body('email').isEmail().normalizeEmail().withMessage('Invalid email address'),
  body('password').notEmpty().withMessage('Password is required'),
], validate, async (req, res, next) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email })
    if (!user) return res.status(401).json({ error: 'Invalid email or password' })

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' })

    const token = signToken(user._id)
    logger.info(`User logged in: ${email}`)
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } })
  } catch (err) { next(err) }
})

// POST /api/auth/logout
router.post('/logout', auth, (req, res) => {
  // JWT is stateless — client deletes the token
  res.json({ message: 'Logged out successfully' })
})

// GET /api/auth/me — get current user info
router.get('/me', auth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select('-passwordHash')
    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json({ user: { id: user._id, name: user.name, email: user.email, portalConnected: user.portalConnected } })
  } catch (err) { next(err) }
})

module.exports = router
