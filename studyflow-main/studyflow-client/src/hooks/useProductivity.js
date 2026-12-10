import { useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import { calcProductivityScore, saveProductivityScore, getLast7DaysScores } from '../utils/productivityCalc'

export function useProductivity({ tasks, habits, studyHoursToday = 0 } = {}) {
  const { user } = useAuth()

  const score = useMemo(() => {
    const result = calcProductivityScore({ tasks: tasks || [], habits: habits || [], studyHoursToday })
    if (user?.id) saveProductivityScore(user.id, result.total)
    return result
  }, [tasks, habits, studyHoursToday, user?.id])

  const last7Days = useMemo(() => {
    if (!user?.id) return []
    return getLast7DaysScores(user.id)
  }, [user?.id, score.total])

  return { score, last7Days }
}
