export default function AnalyticsPage() {
  return (
    <div className="flex flex-col items-center justify-center h-full py-24 gap-6">
      <span className="text-5xl">📈</span>
      <h2 className="text-2xl font-bold text-gray-100">Analytics</h2>
      <p className="text-gray-400 text-center max-w-md text-sm leading-relaxed">
        This section will show subject performance charts, CGPA trend graphs,
        weak subject detection, and AI-powered grade predictions.
        Available once your marks data is complete.
      </p>
      <div className="flex gap-3 mt-2">
        <span className="text-xs bg-gray-800 text-gray-400 px-3 py-1 rounded-full">Subject Performance</span>
        <span className="text-xs bg-gray-800 text-gray-400 px-3 py-1 rounded-full">CGPA Trend</span>
        <span className="text-xs bg-gray-800 text-gray-400 px-3 py-1 rounded-full">Grade Prediction</span>
      </div>
    </div>
  )
}
