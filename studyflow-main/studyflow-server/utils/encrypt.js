const crypto = require('crypto')

const ALGORITHM = 'aes-256-gcm'

function getKey() {
  const key = process.env.ENCRYPT_KEY
  if (!key) throw new Error('ENCRYPT_KEY not set in environment')
  return Buffer.from(key, 'hex')
}

function getIV() {
  const iv = process.env.ENCRYPT_IV
  if (!iv) throw new Error('ENCRYPT_IV not set in environment')
  return Buffer.from(iv, 'hex')
}

function encrypt(text) {
  const key = getKey()
  const iv  = getIV()
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  const authTag = cipher.getAuthTag().toString('hex')
  return `${encrypted}:${authTag}`
}

function decrypt(encryptedText) {
  const key = getKey()
  const iv  = getIV()
  const [encrypted, authTag] = encryptedText.split(':')
  if (!encrypted || !authTag) throw new Error('Invalid encrypted data format')
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(Buffer.from(authTag, 'hex'))
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}

module.exports = { encrypt, decrypt }
