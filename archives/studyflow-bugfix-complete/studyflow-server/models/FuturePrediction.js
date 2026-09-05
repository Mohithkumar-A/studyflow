const mongoose = require('mongoose')

const schema = new mongoose.Schema({
  userId:              { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  subjectId:           { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  predictedFinalScore: Number,
  confidencePercent:   Number,
  basedOnCAMarks:      [Number],
  generatedAt:         { type: Date, default: Date.now },
})

module.exports = mongoose.model('FuturePrediction', schema)
