const { calculateDerived } = require('./gradeCalc')

function calculateCGPA(subjects) {
  if (!subjects || subjects.length === 0) return 0
  const totalWeighted = subjects.reduce((sum, s) => sum + (parseFloat(s.credits) * parseFloat(s.derived?.points || 0)), 0)
  const totalCredits  = subjects.reduce((sum, s) => sum + parseFloat(s.credits), 0)
  return totalCredits > 0 ? parseFloat((totalWeighted / totalCredits).toFixed(2)) : 0
}

function predictCGPA(subjects, subjectId, expectedFinal) {
  const modified = subjects.map(s => {
    if (s._id.toString() !== subjectId) return s
    const derived = calculateDerived({ ...s.marks, finalExam: parseFloat(expectedFinal) || 0 })
    return { ...s.toObject ? s.toObject() : s, derived }
  })
  return calculateCGPA(modified)
}

function minimumRequired(subject, targetGrade) {
  const gradeToTotal = { 'O': 90, 'A+': 80, 'A': 70, 'B+': 60, 'B': 50, 'C': 40 }
  const targetTotal   = gradeToTotal[targetGrade] || 50
  const ic            = parseFloat(subject.derived?.internalConverted || 0)
  const required      = (targetTotal - ic) / 0.6
  return Math.max(0, Math.min(100, parseFloat(required.toFixed(2))))
}

module.exports = { calculateCGPA, predictCGPA, minimumRequired }
