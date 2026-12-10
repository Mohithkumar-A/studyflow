import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { useGrades } from '../../hooks/useGrades'
import { calcCGPA } from '../../utils/cgpaCalc'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

export default function CGPATrendChart() {
  const { subjects, getSemesters } = useGrades()
  const semesters = getSemesters()

  const cgpaPerSem = semesters.map(sem => {
    const semSubs = subjects.filter(s => s.semester === sem)
    return { sem: `Sem ${sem}`, cgpa: calcCGPA(semSubs) }
  })

  if (cgpaPerSem.length < 1) {
    return <p className="text-center text-sm text-gray-500 py-10">Add subjects across semesters to see your CGPA trend.</p>
  }

  if (cgpaPerSem.length === 1) {
    return (
      <div className="text-center py-8">
        <p className="font-display text-4xl font-bold text-white">{cgpaPerSem[0].cgpa.toFixed(2)}</p>
        <p className="text-sm text-gray-500 mt-2">Semester {semesters[0]} — Add more semesters to see trend</p>
      </div>
    )
  }

  const data = {
    labels: cgpaPerSem.map(d => d.sem),
    datasets: [{
      label: 'CGPA',
      data: cgpaPerSem.map(d => d.cgpa),
      borderColor: '#2563EB',
      backgroundColor: 'rgba(37,99,235,0.12)',
      pointBackgroundColor: '#2563EB',
      pointBorderColor: '#1e40af',
      pointRadius: 6,
      pointHoverRadius: 8,
      fill: true,
      tension: 0.4,
    }],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1f2937',
        borderColor: '#374151',
        borderWidth: 1,
        titleColor: '#f9fafb',
        bodyColor: '#d1d5db',
      },
    },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#9ca3af' } },
      y: {
        min: 0, max: 10,
        grid: { color: 'rgba(255,255,255,0.06)' },
        ticks: { color: '#9ca3af', stepSize: 2 },
      },
    },
  }

  return (
    <div style={{ height: 240 }}>
      <Line data={data} options={options} />
    </div>
  )
}
