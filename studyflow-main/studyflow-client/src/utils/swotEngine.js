// Auto SWOT generation from marks and portal attendance data

export function generateSWOT(subjects, attendanceData = []) {
  const strengths = []
  const weaknesses = []
  const opportunities = []
  const threats = []

  for (const sub of subjects) {
    const total = parseFloat(sub.derived?.total || 0)
    const name = sub.name
    const grade = sub.derived?.grade || 'N/A'

    // Find attendance for this subject
    const att = attendanceData.find(a =>
      a.subject?.toLowerCase().includes(name.toLowerCase()) ||
      name.toLowerCase().includes(a.subject?.toLowerCase())
    )
    const attPercent = att ? parseFloat(att.percent || 0) : null

    // Strengths: total >= 80
    if (total >= 80) {
      strengths.push({
        subject: name,
        score: total,
        grade,
        recommendation: `Excellent performance! Maintain consistency and help peers.`,
      })
    }

    // Weaknesses: total < 60 OR attendance < 70%
    if (total < 60 || (attPercent !== null && attPercent < 70)) {
      weaknesses.push({
        subject: name,
        score: total,
        grade,
        attendance: attPercent,
        recommendation: total < 60
          ? `Focus more on this subject. Allocate 2+ extra hours per week.`
          : `Attendance is below 70%. Attend all upcoming classes.`,
      })
    }

    // Opportunities: score 60–79 (small improvement = big CGPA gain)
    if (total >= 60 && total < 80) {
      opportunities.push({
        subject: name,
        score: total,
        grade,
        recommendation: `A 10-mark improvement could push you to the next grade band.`,
      })
    }

    // Threats: score < 50 OR attendance < 65%
    if (total < 50 || (attPercent !== null && attPercent < 65)) {
      threats.push({
        subject: name,
        score: total,
        grade,
        attendance: attPercent,
        recommendation: total < 50
          ? `Risk of failing. Seek tutor support immediately.`
          : `Critical attendance shortage. May be barred from exams.`,
      })
    }
  }

  return { strengths, weaknesses, opportunities, threats }
}
