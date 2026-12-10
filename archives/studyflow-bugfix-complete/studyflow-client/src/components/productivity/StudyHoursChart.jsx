import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { format, parseISO } from 'date-fns'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const goalPlugin = {
  id: 'goalLine',
  afterDraw(chart) {
    const { ctx, scales: { y } } = chart
    if (!y) return
    const yVal = y.getPixelForValue(3)
    ctx.save()
    ctx.beginPath()
    ctx.strokeStyle = 'rgba(99,102,241,0.7)'
    ctx.lineWidth = 1.5
    ctx.setLineDash([5, 4])
    ctx.moveTo(chart.chartArea.left, yVal)
    ctx.lineTo(chart.chartArea.right, yVal)
    ctx.stroke()
    ctx.fillStyle = 'rgba(99,102,241,0.8)'
    ctx.font = '10px sans-serif'
    ctx.fillText('Goal: 3h', chart.chartArea.right + 4, yVal + 4)
    ctx.restore()
  }
}

export default function StudyHoursChart({ weeklyHours, totalWeekHours, weeklyAverage }) {
  const labels = weeklyHours.map(d => {
    try { return format(parseISO(d.date), 'EEE') } catch { return d.date }
  })

  const colors = weeklyHours.map(d =>
    d.hours === 0 ? 'rgba(248,113,113,0.75)' :
    d.hours >= 5  ? 'rgba(34,197,94,0.8)' :
                    'rgba(59,130,246,0.8)'
  )

  const data = {
    labels,
    datasets: [{
      label: 'Study Hours',
      data: weeklyHours.map(d => d.hours),
      backgroundColor: colors,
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
        callbacks: { label: ctx => `${ctx.raw}h studied` },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#9ca3af' } },
      y: {
        min: 0,
        grid: { color: 'rgba(255,255,255,0.06)' },
        ticks: { color: '#9ca3af', callback: v => `${v}h` },
      },
    },
  }

  return (
    <div>
      <div style={{ height: 200 }}>
        <Bar data={data} options={options} plugins={[goalPlugin]} />
      </div>
      <p className="text-xs text-gray-500 text-center mt-3">
        This week: <span className="text-white font-semibold">{totalWeekHours.toFixed(1)}h total</span>
        {' '}&nbsp;|&nbsp;{' '}
        Daily average: <span className="text-white font-semibold">{weeklyAverage}h</span>
      </p>
    </div>
  )
}
