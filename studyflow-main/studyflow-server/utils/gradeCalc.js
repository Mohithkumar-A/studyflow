const { GRADE_SCALE } = require('../config/constants')

function getGrade(total, customScale) {
  const scale = customScale || GRADE_SCALE
  for (const entry of scale) {
    if (total >= entry.min) return { grade: entry.grade, points: entry.points }
  }
  return { grade: 'F', points: 0 }
}

function calculateDerived(marks, customScale) {
  const {
    mid1 = 0, mid2 = 0,
    tut1 = 0, tut2 = 0,
    project = 0,
    finalExam = 0,
  } = marks

  const internalTotal     = parseFloat(mid1) + parseFloat(mid2) +
                            parseFloat(tut1) + parseFloat(tut2) + parseFloat(project)
  const internalConverted = (internalTotal / 50) * 40
  const finalConverted    = (parseFloat(finalExam) / 100) * 60
  const total             = internalConverted + finalConverted
  const { grade, points } = getGrade(total, customScale)

  return {
    internalTotal:     parseFloat(internalTotal.toFixed(2)),
    internalConverted: parseFloat(internalConverted.toFixed(2)),
    finalConverted:    parseFloat(finalConverted.toFixed(2)),
    total:             parseFloat(total.toFixed(2)),
    grade,
    points,
  }
}

module.exports = { calculateDerived, getGrade }
