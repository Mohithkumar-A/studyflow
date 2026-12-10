const GRADE_SCALE = [
  { min: 90, grade: 'O',  points: 10 },
  { min: 80, grade: 'A+', points: 9  },
  { min: 70, grade: 'A',  points: 8  },
  { min: 60, grade: 'B+', points: 7  },
  { min: 50, grade: 'B',  points: 6  },
  { min: 40, grade: 'C',  points: 5  },
  { min: 0,  grade: 'F',  points: 0  },
]

const MARK_MAXES = {
  mid1: 30, mid2: 30,
  tut1: 6,  tut2: 6,
  project: 8,
  finalExam: 100,
  internalTotal: 50,
  internalConverted: 40,
  finalConverted: 60,
  total: 100,
}

const ECAMPUS_URLS = {
  login:        '/studzone',
  home:         '/studzone/Home/Menu',
  timetable:    '/studzone/Attendance/TimeTable',
  subjects:     '/studzone/Attendance/courseplan',
  marks:        '/studzone/ContinuousAssessment/CAMarksView',
  testTimetable:'/studzone/ContinuousAssessment/CATestTimeTable',
}

module.exports = { GRADE_SCALE, MARK_MAXES, ECAMPUS_URLS }
