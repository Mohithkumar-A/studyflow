const router    = require('express').Router()
const { body }  = require('express-validator')
const StickyNote= require('../models/StickyNote')
const auth      = require('../middleware/auth')
const validate  = require('../middleware/validate')

router.use(auth)

router.get('/', async (req, res, next) => {
  try {
    const notes = await StickyNote.find({ userId: req.userId }).sort({ createdAt: -1 })
    res.json({ notes })
  } catch (err) { next(err) }
})

router.post('/', [
  body('text').trim().notEmpty().withMessage('Note text is required'),
], validate, async (req, res, next) => {
  try {
    const note = await StickyNote.create({ ...req.body, userId: req.userId })
    res.status(201).json({ note })
  } catch (err) { next(err) }
})

router.put('/:id', async (req, res, next) => {
  try {
    const note = await StickyNote.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      req.body,
      { new: true }
    )
    if (!note) return res.status(404).json({ error: 'Note not found' })
    res.json({ note })
  } catch (err) { next(err) }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const note = await StickyNote.findOneAndDelete({ _id: req.params.id, userId: req.userId })
    if (!note) return res.status(404).json({ error: 'Note not found' })
    res.json({ message: 'Note deleted' })
  } catch (err) { next(err) }
})

module.exports = router
