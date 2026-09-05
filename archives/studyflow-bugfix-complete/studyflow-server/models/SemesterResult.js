const mongoose = require('mongoose')

const SemesterResultSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  scrapedAt:      { type: Date, default: Date.now },
  cumulativeCGPA: { type: Number, default: null },
  semesters: [{
    semesterIndex: Number,
    semCGPA:       Number,
    totalCredits:  Number,
    subjects: [{
      code:        String,
      name:        String,
      credits:     Number,
      grade:       String,
      gradePoints: Number,
      total:       Number,
    }],
  }],
})

module.exports = mongoose.model('SemesterResult', SemesterResultSchema)
