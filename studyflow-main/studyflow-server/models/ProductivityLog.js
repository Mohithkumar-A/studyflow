const mongoose = require('mongoose')

const ProductivityLogSchema = new mongoose.Schema({
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date:       { type: String, required: true }, // YYYY-MM-DD
  tasksScore: { type: Number, default: 0 },
  habitsScore:{ type: Number, default: 0 },
  studyScore: { type: Number, default: 0 },
  totalScore: { type: Number, default: 0 },
  createdAt:  { type: Date, default: Date.now },
})

// Enforce one log per user per day
ProductivityLogSchema.index({ userId: 1, date: 1 }, { unique: true })

module.exports = mongoose.model('ProductivityLog', ProductivityLogSchema)
