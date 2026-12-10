import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { SignalIcon } from '@heroicons/react/24/outline'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

// Custom plugin: 75% threshold dashed line
const thresholdPlugin = {
  id: 'threshold',
  afterDraw(chart) {
    const { ctx, scales: { x, y } } = chart
    if (!y) return
    const yVal = y.getPixelForValue(75)
    ctx.save()
    ctx.beginPath()
    ctx.strokeStyle = 'rgba(245,158,11,0.7)'
    ctx.lineWidth = 1.5
    ctx.setLineDash([6, 4])
    ctx.moveTo(chart.chartArea.left, yVal)
    ctx.lineTo(chart.chartArea.right, yVal)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = 'rgba(245,158,11,0.8)'
    ctx.font = '11px sans-serif'
    ctx.fillText('75%', chart.chartArea.right + 4, yVal + 4)
    ctx.restore()
  },
}

export default function AttendanceChart({ attendance, isConnected }) {
  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <SignalIcon className="h-10 w-10 text-gray-600 mb-3" />
        <p className="text-sm font-medium text-gray-400">Connect eCampus portal to see attendance data</p>
        <p className="text-xs text-gray-600 mt-1">Portal → Connect eCampus</p>
      </div>
    )
  }

  if (!attendance.length) {
    return <p className="text-center text-sm text-gray-500 py-10">No attendance data synced yet. Try syncing your portal.</p>
  }

  const subjects = attendance.map(a => a.subject?.length > 14 ? a.subject.slice(0, 12) + '…' : a.subject)
  const percents = attendance.map(a => parseFloat(a.percent || 0))
  const colors = percents.map(p => p >= 75 ? 'rgba(16,163,74,0.8)' : 'rgba(220,38,38,0.8)')

  const data = {
    labels: subjects,
    datasets: [{
      label: 'Attendance %',
      data: percents,
      backgroundColor: colors,
      borderRadius: 6,
      borderSkipped: false,
    }],
  }

  const options = {
    indexAxis: 'y',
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
            const a = attendance[ctx.dataIndex]
            return [`Attendance: ${ctx.raw}%`, `${a.attended}/${a.total} classes`]
          }
        }
      },
    },
    scales: {
      x: {
        min: 0, max: 100,
        grid: { color: 'rgba(255,255,255,0.06)' },
        ticks: { color: '#9ca3af', callback: v => v + '%' },
      },
      y: {
        grid: { display: false },
        ticks: { color: '#9ca3af', font: { size: 11 } },
      },
    },
  }

  return (
    <div style={{ height: Math.max(200, attendance.length * 44) }}>
      <Bar data={data} options={options} plugins={[thresholdPlugin]} />
    </div>
  )
}
