const mongoose = require('mongoose')

const StickyNoteSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  text:     { type: String, required: true },
  author:   { type: String, default: '' },
  category: { type: String, default: '' },
  colorIdx: { type: Number, default: 0 },
  createdAt:{ type: Date, default: Date.now },
})

module.exports = mongoose.model('StickyNote', StickyNoteSchema)
