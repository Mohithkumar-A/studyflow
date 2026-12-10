import api from './api'

export const connect = (credentials) => api.post('/api/portal/connect', credentials)
export const disconnect = () => api.delete('/api/portal/disconnect')
export const manualSync = () => api.get('/api/portal/sync')
export const getStatus = () => api.get('/api/portal/status')
export const getAttendance = () => api.get('/api/portal/attendance')
export const getCaMarks = () => api.get('/api/portal/marks')
export const getTimetable = () => api.get('/api/portal/timetable')
export const getSubjects = () => api.get('/api/portal/subjects')
export const getExamTimetable = () => api.get('/api/portal/examtimetable')
