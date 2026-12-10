const mongoose = require('mongoose')

const TaskSchema = new mongoose.Schema({
  userId:            { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  taskName:          { type: String, required: true, trim: true },
  description:       { type: String, default: '' },
  subject:           { type: String, default: '' },
  date:              { type: Date },
  time:              { type: String, default: '' },
  reminderFrequency: { type: String, enum: ['once','daily','weekly','custom','none'], default: 'once' },
  completed:         { type: Boolean, default: false },
  ignored:           { type: Boolean, default: false },
  priority:          { type: String, enum: ['high','medium','low'], default: 'medium' },
  createdAt:         { type: Date, default: Date.now },
})

module.exports = mongoose.model('Task', TaskSchema)
