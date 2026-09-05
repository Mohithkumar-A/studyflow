require('dotenv').config()

const express    = require('express')
const helmet     = require('helmet')
const cors       = require('cors')
const morgan     = require('morgan')
const connectDB  = require('./config/db')
const errorHandler = require('./middleware/errorHandler')
const { startScheduler } = require('./scheduler/cron')
const logger     = require('./utils/logger')

const app = express()

// Connect to MongoDB
connectDB()

// Security middleware
app.use(helmet())
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}))

// Body parsing
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// HTTP logging
app.use(morgan('dev'))

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' })
})

// API Routes
app.use('/api/auth',        require('./routes/auth'))
app.use('/api/tasks',       require('./routes/tasks'))
app.use('/api/habits',      require('./routes/habits'))
app.use('/api/timetable',   require('./routes/timetable'))
app.use('/api/subjects',    require('./routes/subjects'))
app.use('/api/grades',      require('./routes/grades'))
app.use('/api/distractions',require('./routes/distractions'))
app.use('/api/exams',       require('./routes/exams'))
app.use('/api/notes',       require('./routes/notes'))
app.use('/api/productivity',require('./routes/productivity'))
app.use('/api/portal',      require('./routes/portal'))
app.use('/api/results',     require('./routes/results'))
app.use('/api/swot',        require('./routes/swot'))

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` })
})

// Global error handler
app.use(errorHandler)

// Start server
const PORT = process.env.PORT || 5000
app.listen(PORT, async () => {
  logger.info(`StudyFlow server running on port ${PORT}`)
  logger.info(`Frontend URL: ${process.env.FRONTEND_URL}`)
  logger.info(`MongoDB: ${process.env.MONGODB_URI}`)

  // Start background scrape scheduler
  startScheduler()

  // Seed demo account if it doesn't exist
  await seedDemoAccount()
})

// Create demo account on startup
async function seedDemoAccount() {
  try {
    const User   = require('./models/User')
    const bcrypt = require('bcryptjs')

    const email = process.env.DEMO_EMAIL || 'demo@studyflow.app'
    const exists = await User.findOne({ email })
    if (exists) {
      logger.info(`[SEED] Demo account already exists: ${email}`)
      return
    }

    const passwordHash = await bcrypt.hash(process.env.DEMO_PASSWORD || 'Demo@1234', 10)
    await User.create({
      name:         process.env.DEMO_NAME || 'Demo Student',
      email,
      passwordHash,
      portalConnected: false,
    })
    logger.info(`[SEED] Demo account created: ${email}`)
  } catch (err) {
    logger.error(`[SEED] Failed to create demo account: ${err.message}`)
  }
}

module.exports = app
