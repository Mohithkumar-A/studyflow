import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { getLast7DaysScores } from '../../utils/productivityCalc'
import { format, parseISO } from 'date-fns'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

function scoreColor(score) {
  if (score >= 70) return 'rgba(16,163,74,0.85)'
  if (score >= 40) return 'rgba(245,158,11,0.85)'
  return 'rgba(220,38,38,0.85)'
}

export default function WeeklyProductivityChart({ userId }) {
  const days = getLast7DaysScores(userId)

  const labels = days.map(d => {
    try { return format(parseISO(d.date), 'EEE') } catch { return d.date }
  })

  const data = {
    labels,
    datasets: [{
      label: 'Productivity Score',
      data: days.map(d => d.score),
      backgroundColor: days.map(d => scoreColor(d.score)),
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
          label: ctx => `Score: ${ctx.raw}%`,
        },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#9ca3af' } },
      y: {
        min: 0, max: 100,
        grid: { color: 'rgba(255,255,255,0.06)' },
        ticks: { color: '#9ca3af', callback: v => v + '%' },
      },
    },
  }

  return (
    <div style={{ height: 220 }}>
      <Bar data={data} options={options} />
    </div>
  )
}
