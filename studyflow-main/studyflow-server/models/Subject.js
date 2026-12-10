const mongoose = require('mongoose')

const SubjectSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  semester: { type: Number, default: 1 },
  name:     { type: String, required: true, trim: true },
  code:     { type: String, default: '', trim: true },
  credits:  { type: Number, required: true, default: 3 },
  faculty:  { type: String, default: '' },
  marks: {
    mid1:     { type: Number, default: 0 },
    mid2:     { type: Number, default: 0 },
    tut1:     { type: Number, default: 0 },
    tut2:     { type: Number, default: 0 },
    project:  { type: Number, default: 0 },
    finalExam:{ type: Number, default: 0 },
  },
  derived: {
    internalTotal:     { type: Number, default: 0 },
    internalConverted: { type: Number, default: 0 },
    finalConverted:    { type: Number, default: 0 },
    total:             { type: Number, default: 0 },
    grade:             { type: String, default: 'F' },
    points:            { type: Number, default: 0 },
  },
  source:    { type: String, enum: ['manual','portal'], default: 'manual' },
  createdAt: { type: Date, default: Date.now },
})

module.exports = mongoose.model('Subject', SubjectSchema)
