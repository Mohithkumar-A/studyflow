// All calculations use parseFloat, never parseInt
// All display values use .toFixed(2)

export function calcInternalTotal(marks) {
  const { mid1 = 0, mid2 = 0, tut1 = 0, tut2 = 0, project = 0 } = marks
  return parseFloat(mid1) + parseFloat(mid2) + parseFloat(tut1) + parseFloat(tut2) + parseFloat(project)
}

export function calcInternalConverted(internalTotal) {
  return (parseFloat(internalTotal) / 50) * 40
}

export function calcFinalConverted(finalExam) {
  return (parseFloat(finalExam || 0) / 100) * 60
}

export function calcTotal(internalConverted, finalConverted) {
  return parseFloat(internalConverted) + parseFloat(finalConverted)
}

export function getGrade(total, scheme = null) {
  const defaultScheme = [
    { min: 90, grade: 'O', points: 10 },
    { min: 80, grade: 'A+', points: 9 },
    { min: 70, grade: 'A', points: 8 },
    { min: 60, grade: 'B+', points: 7 },
    { min: 50, grade: 'B', points: 6 },
    { min: 40, grade: 'C', points: 5 },
    { min: 0, grade: 'F', points: 0 },
  ]
  const gradeScale = scheme || defaultScheme
  const t = parseFloat(total)
  for (const g of gradeScale) {
    if (t >= g.min) return { grade: g.grade, points: g.points }
  }
  return { grade: 'F', points: 0 }
}

export function calcDerived(marks, scheme = null) {
  const internalTotal = calcInternalTotal(marks)
  const internalConverted = calcInternalConverted(internalTotal)
  const finalConverted = calcFinalConverted(marks.finalExam)
  const total = calcTotal(internalConverted, finalConverted)
  const { grade, points } = getGrade(total, scheme)
  return {
    internalTotal: parseFloat(internalTotal.toFixed(2)),
    internalConverted: parseFloat(internalConverted.toFixed(2)),
    finalConverted: parseFloat(finalConverted.toFixed(2)),
    total: parseFloat(total.toFixed(2)),
    grade,
    points,
  }
}

export function getGradeColor(grade) {
  const map = {
    'O': 'text-green-400',
    'A+': 'text-emerald-400',
    'A': 'text-blue-400',
    'B+': 'text-indigo-400',
    'B': 'text-yellow-400',
    'C': 'text-orange-400',
    'F': 'text-red-400',
  }
  return map[grade] || 'text-gray-400'
}

export function getGradeBgColor(grade) {
  const map = {
    'O': 'bg-green-500/20 text-green-400',
    'A+': 'bg-emerald-500/20 text-emerald-400',
    'A': 'bg-blue-500/20 text-blue-400',
    'B+': 'bg-indigo-500/20 text-indigo-400',
    'B': 'bg-yellow-500/20 text-yellow-400',
    'C': 'bg-orange-500/20 text-orange-400',
    'F': 'bg-red-500/20 text-red-400',
  }
  return map[grade] || 'bg-gray-500/20 text-gray-400'
}
