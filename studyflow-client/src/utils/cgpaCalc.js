// CGPA calculation, prediction, and requirements engine
// All values use parseFloat, display with .toFixed(2)
import { calcDerived, getGrade } from './gradeCalc'

export function calcCGPA(subjects) {
  if (!subjects || subjects.length === 0) return 0
  let totalWeightedPoints = 0
  let totalCredits = 0
  for (const sub of subjects) {
    const credits = parseFloat(sub.credits) || 0
    const points = parseFloat(sub.derived?.points) || 0
    totalWeightedPoints += credits * points
    totalCredits += credits
  }
  if (totalCredits === 0) return 0
  return parseFloat((totalWeightedPoints / totalCredits).toFixed(2))
}

export function predictCGPA(subjects, predictions) {
  // predictions: { subjectId: expectedFinalExamMarks }
  const updated = subjects.map(sub => {
    if (predictions[sub.id] !== undefined) {
      const newMarks = { ...sub.marks, finalExam: predictions[sub.id] }
      const derived = calcDerived(newMarks)
      return { ...sub, derived }
    }
    return sub
  })
  return calcCGPA(updated)
}

export function calcRequiredFinal(internalConverted, targetTotal) {
  // requiredFinal = (targetTotal - internalConverted) / 0.6
  const required = (parseFloat(targetTotal) - parseFloat(internalConverted)) / 0.6
  return Math.max(0, Math.min(100, parseFloat(required.toFixed(2))))
}

export function getTargetTotal(targetGrade) {
  const map = { 'O': 90, 'A+': 80, 'A': 70, 'B+': 60, 'B': 50, 'C': 40 }
  return map[targetGrade] || 40
}

export function cgpaImpactIfImproved(subjects, subjectId, extraMarks) {
  const updated = subjects.map(sub => {
    if (sub.id === subjectId) {
      const newTotal = Math.min(100, parseFloat(sub.derived?.total || 0) + parseFloat(extraMarks))
      const { points } = getGrade(newTotal)
      return { ...sub, derived: { ...sub.derived, total: newTotal, points } }
    }
    return sub
  })
  return calcCGPA(updated)
}
