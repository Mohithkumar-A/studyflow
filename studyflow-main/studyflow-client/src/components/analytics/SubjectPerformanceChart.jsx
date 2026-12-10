import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import EmptyState from '../ui/EmptyState'
import { useNavigate } from 'react-router-dom'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

function gradeColor(grade) {
  const map = {
    'O':  'rgba(16,163,74,0.85)',
    'A+': 'rgba(52,211,153,0.85)',
    'A':  'rgba(59,130,246,0.85)',
    'B+': 'rgba(99,102,241,0.85)',
    'B':  'rgba(245,158,11,0.85)',
    'C':  'rgba(249,115,22,0.85)',
    'F':  'rgba(220,38,38,0.85)',
  }
  return map[grade] || 'rgba(107,114,128,0.85)'
}

export default function SubjectPerformanceChart({ subjects }) {
  const navigate = useNavigate()

  if (!subjects.length) {
    return <EmptyState icon="📊" message="No subjects yet" buttonLabel="Add Subjects" onButtonClick={() => navigate('/dashboard/grades')} />
  }

  const data = {
    labels: subjects.map(s => s.name.length > 14 ? s.name.slice(0, 12) + '…' : s.name),
    datasets: [{
      label: 'Total Score',
      data: subjects.map(s => parseFloat(s.derived?.total?.toFixed(2) || 0)),
      backgroundColor: subjects.map(s => gradeColor(s.derived?.grade)),
      borderRadius: 8,
      borderSkipped: false,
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
        callbacks: {
          label: (ctx) => {
            const sub = subjects[ctx.dataIndex]
            return [`Score: ${ctx.raw}/100`, `Grade: ${sub.derived?.grade || '—'}`, `Points: ${sub.derived?.points || 0}`]
          }
        }
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(255,255,255,0.04)' },
        ticks: { color: '#9ca3af', font: { size: 11 } },
      },
      y: {
        min: 0, max: 100,
        grid: { color: 'rgba(255,255,255,0.06)' },
        ticks: { color: '#9ca3af', font: { size: 11 } },
      },
    },
  }

  return (
    <div style={{ height: 260 }}>
      <Bar data={data} options={options} />
    </div>
  )
}
