const mongoose = require('mongoose')

const TimetableSchema = new mongoose.Schema({
  userId:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  day:            { type: String, required: true },
  period:         { type: Number },
  time:           { type: String },
  subject:        { type: String, required: true },
  code:           { type: String, default: '' },
  classroom:      { type: String, default: '' },
  faculty:        { type: String, default: '' },
  isLab:          { type: Boolean, default: false },
  // ── NEW FIELD ──────────────────────────────────────────────────────────
  // true for the second (and beyond) period of a colspan lab block.
  // The frontend uses this to render a dimmed "cont." tile instead of
  // a full session card, so the user sees the slot is occupied.
  isContinuation: { type: Boolean, default: false },
  // ──────────────────────────────────────────────────────────────────────
  source:         { type: String, enum: ['portal', 'manual'], default: 'manual' },
  createdAt:      { type: Date, default: Date.now },
})

module.exports = mongoose.model('Timetable', TimetableSchema)
