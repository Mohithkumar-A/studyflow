import { useState, useEffect, useCallback, useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import { calcDerived } from '../utils/gradeCalc'
import { calcCGPA } from '../utils/cgpaCalc'

function getSubjectsKey(userId) { return `studyflow_grades_${userId}` }
function getSchemeKey(userId) { return `studyflow_scheme_${userId}` }

function load(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') }
  catch { return null }
}

const defaultScheme = [
  { min: 90, grade: 'O', points: 10 },
  { min: 80, grade: 'A+', points: 9 },
  { min: 70, grade: 'A', points: 8 },
  { min: 60, grade: 'B+', points: 7 },
  { min: 50, grade: 'B', points: 6 },
  { min: 40, grade: 'C', points: 5 },
  { min: 0, grade: 'F', points: 0 },
]

export function useGrades() {
  const { user } = useAuth()
  const [subjects, setSubjects] = useState([])
  const [gradingScheme, setGradingScheme] = useState(defaultScheme)

  useEffect(() => {
    if (!user?.id) return
    const loaded = load(getSubjectsKey(user.id))
    if (loaded) setSubjects(loaded)
    const scheme = load(getSchemeKey(user.id))
    if (scheme) setGradingScheme(scheme)
  }, [user?.id])

  const persistSubjects = useCallback((newSubjects) => {
    setSubjects(newSubjects)
    if (user?.id) localStorage.setItem(getSubjectsKey(user.id), JSON.stringify(newSubjects))
  }, [user?.id])

  const addSubject = useCallback((data) => {
    const marks = data.marks || { mid1: 0, mid2: 0, tut1: 0, tut2: 0, project: 0, finalExam: 0 }
    const derived = calcDerived(marks, gradingScheme)
    const subject = {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      userId: user?.id,
      semester: data.semester || '1',
      source: 'manual',
      ...data,
      marks,
      derived,
      createdAt: new Date().toISOString(),
    }
    persistSubjects([...subjects, subject])
    return subject
  }, [subjects, persistSubjects, gradingScheme, user?.id])

  const editSubject = useCallback((id, updates) => {
    persistSubjects(subjects.map(s => {
      if (s.id !== id) return s
      const merged = { ...s, ...updates }
      if (updates.marks) {
        merged.marks = { ...s.marks, ...updates.marks }
        merged.derived = calcDerived(merged.marks, gradingScheme)
      }
      return merged
    }))
  }, [subjects, persistSubjects, gradingScheme])

  const updateMark = useCallback((id, field, value) => {
    persistSubjects(subjects.map(s => {
      if (s.id !== id) return s
      const newMarks = { ...s.marks, [field]: parseFloat(value) || 0 }
      const derived = calcDerived(newMarks, gradingScheme)
      return { ...s, marks: newMarks, derived }
    }))
  }, [subjects, persistSubjects, gradingScheme])

  const deleteSubject = useCallback((id) => {
    persistSubjects(subjects.filter(s => s.id !== id))
  }, [subjects, persistSubjects])

  const saveScheme = useCallback((scheme) => {
    setGradingScheme(scheme)
    if (user?.id) localStorage.setItem(getSchemeKey(user.id), JSON.stringify(scheme))
    // Recalculate all derived values with new scheme
    persistSubjects(subjects.map(s => ({
      ...s,
      derived: calcDerived(s.marks, scheme),
    })))
  }, [subjects, persistSubjects, user?.id])

  const cgpa = useMemo(() => calcCGPA(subjects), [subjects])

  const getSemesterSubjects = useCallback((semester) => {
    return subjects.filter(s => s.semester === semester)
  }, [subjects])

  const getSemesters = useCallback(() => {
    return [...new Set(subjects.map(s => s.semester))].sort()
  }, [subjects])

  return {
    subjects,
    addSubject,
    editSubject,
    updateMark,
    deleteSubject,
    cgpa,
    gradingScheme,
    saveScheme,
    getSemesterSubjects,
    getSemesters,
  }
}
