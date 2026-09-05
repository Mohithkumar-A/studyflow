const mongoose = require('mongoose')

const PortalSessionSchema = new mongoose.Schema({
  userId:            { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  encryptedUsername: { type: String, required: true },
  encryptedPassword: { type: String, required: true },
  sessionCookie:     { type: String, default: null },
  sessionExpiresAt:  { type: Date, default: null },
  lastLoginAt:       { type: Date, default: null },
  createdAt:         { type: Date, default: Date.now },
})

module.exports = mongoose.model('PortalSession', PortalSessionSchema)
