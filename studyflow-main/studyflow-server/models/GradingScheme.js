const mongoose = require('mongoose')

const GradingSchemeSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  semester: { type: Number, default: 1 },
  components: [{
    name: String, maxMarks: Number, weightage: Number,
  }],
  gradeScale: [{
    minScore: Number, grade: String, points: Number,
  }],
  createdAt: { type: Date, default: Date.now },
})

module.exports = mongoose.model('GradingScheme', GradingSchemeSchema)
