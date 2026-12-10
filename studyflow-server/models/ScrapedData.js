const mongoose = require('mongoose')

const ScrapedDataSchema = new mongoose.Schema({
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  lastSynced: { type: Date, default: null },
  syncStatus: { type: String, enum: ['success','error','syncing'], default: 'success' },

  // FIX 5: Full marks schema with all possible fields
  caMarks: [{
    subject:       String,
    code:          { type: String, default: '' },
    type:          { type: String, enum: ['theory','lab'], default: 'theory' },
    // Standard names used throughout the app
    mid1:          { type: Number, default: null },
    mid2:          { type: Number, default: null },
    // Additional eCampus fields (null = pending/not available)
    ca1:           { type: Number, default: null },
    ca2:           { type: Number, default: null },
    assignment:    { type: Number, default: null },
    tut1:          { type: Number, default: null },
    tut2:          { type: Number, default: null },
    presentation:  { type: Number, default: null },
    internalTotal: { type: Number, default: null },
    convertedTotal:{ type: Number, default: null },
    remarks:       { type: String, default: null },
  }],

  timetable: [{
    day:       String,
    period:    { type: Number, default: 0 },
    time:      String,
    subject:   String,
    code:      { type: String, default: '' },
    isLab:     { type: Boolean, default: false },
    classroom: { type: String, default: '' },
    faculty:   { type: String, default: '' },
  }],

  subjects: [{
    name:    String,
    code:    String,
    credits: { type: Number, default: 3 },
    faculty: { type: String, default: '' },
  }],

  examTimetable: [{
    examName: String,
    subject:  String,
    code:     { type: String, default: '' },
    date:     String,
    time:     { type: String, default: '' },
    venue:    { type: String, default: '' },
    slotNo:   { type: String, default: '' },
    daysLeft: { type: Number, default: 0 },
  }],

  // Kept in schema for future use — not displayed in UI
  attendance: [{
    subject:  String,
    attended: Number,
    total:    Number,
    percent:  Number,
  }],

  studentInfo: {
    rollNo:   { type: String, default: '' },
    name:     { type: String, default: '' },
    program:  { type: String, default: '' },
    semester: { type: String, default: '' },
  },

  syncHistory: [{
    timestamp:     { type: Date, default: Date.now },
    status:        String,
    message:       { type: String, default: '' },
    recordsFetched:{ type: Number, default: 0 },
  }],
})

module.exports = mongoose.model('ScrapedData', ScrapedDataSchema)
