const mongoose = require('mongoose')

const HabitSchema = new mongoose.Schema({
  userId:            { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name:              { type: String, required: true, trim: true },
  frequency:         { type: String, enum: ['Daily','Weekdays','Weekends','Weekly','daily','weekly'], default: 'Daily' },
  streak:            { type: Number, default: 0 },
  completionHistory: [{ date: String, completed: Boolean }],
  createdAt:         { type: Date, default: Date.now },
})

module.exports = mongoose.model('Habit', HabitSchema)
