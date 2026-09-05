const mongoose = require('mongoose')

const DistractionSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  category: { type: String, enum: ['YouTube','Instagram','Gaming','Social Media','Other'], required: true },
  minutes:  { type: Number, required: true, min: 1 },
  date:     { type: Date, default: Date.now },
  createdAt:{ type: Date, default: Date.now },
})

module.exports = mongoose.model('Distraction', DistractionSchema)
