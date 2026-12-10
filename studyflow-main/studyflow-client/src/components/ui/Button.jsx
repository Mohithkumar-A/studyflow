// Button.jsx
export default function Button({ children, variant = 'primary', size = 'md', className = '', ...props }) {
  const base = 'inline-flex items-center gap-2 rounded-xl font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed'
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-500 shadow-md hover:shadow-blue-500/25',
    secondary: 'border border-gray-700 bg-gray-800 text-gray-200 hover:bg-gray-700',
    danger: 'bg-red-600 text-white hover:bg-red-500',
    ghost: 'text-gray-400 hover:text-white hover:bg-gray-800',
    accent: 'bg-purple-600 text-white hover:bg-purple-500',
  }
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  }
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  )
}
