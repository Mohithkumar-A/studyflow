const mongoose = require('mongoose')

const ExamCountdownSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  examName: { type: String, required: true, trim: true },
  subject:  { type: String, default: '', trim: true },
  examDate: { type: Date, required: true },
  time:     { type: String, default: '' },
  venue:    { type: String, default: '' },
  notes:    { type: String, default: '' },
  source:   { type: String, enum: ['manual','portal'], default: 'manual' },
  createdAt:{ type: Date, default: Date.now },
})

module.exports = mongoose.model('ExamCountdown', ExamCountdownSchema)
