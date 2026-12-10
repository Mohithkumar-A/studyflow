import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { Doughnut } from 'react-chartjs-2'
import EmptyState from '../ui/EmptyState'

ChartJS.register(ArcElement, Tooltip, Legend)

const GRADE_COLORS = {
  'O':  '#16a34a',
  'A+': '#34d399',
  'A':  '#3b82f6',
  'B+': '#6366f1',
  'B':  '#f59e0b',
  'C':  '#f97316',
  'F':  '#dc2626',
}

export default function GradeDistributionChart({ subjects }) {
  if (!subjects.length) {
    return <EmptyState icon="🍩" message="No grade data yet" description="Add subjects to see distribution" />
  }

  const gradeCounts = {}
  subjects.forEach(s => {
    const g = s.derived?.grade || 'F'
    gradeCounts[g] = (gradeCounts[g] || 0) + 1
  })

  const labels = Object.keys(gradeCounts)
  const counts = labels.map(g => gradeCounts[g])
  const colors = labels.map(g => GRADE_COLORS[g] || '#6b7280')

  const data = {
    labels,
    datasets: [{
      data: counts,
      backgroundColor: colors.map(c => c + 'cc'),
      borderColor: colors,
      borderWidth: 2,
      hoverOffset: 8,
    }],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: {
        position: 'right',
        labels: { color: '#9ca3af', font: { size: 12 }, padding: 12, usePointStyle: true },
      },
      tooltip: {
        backgroundColor: '#1f2937',
        borderColor: '#374151',
        borderWidth: 1,
        titleColor: '#f9fafb',
        bodyColor: '#d1d5db',
        callbacks: {
          label: ctx => ` ${ctx.label}: ${ctx.raw} subject${ctx.raw > 1 ? 's' : ''}`,
        },
      },
    },
  }

  return (
    <div style={{ height: 240 }}>
      <Doughnut data={data} options={options} />
    </div>
  )
}
