interface ProgressRingProps {
	value: number;
	size?: number;
	strokeWidth?: number;
	color?: string;
	label?: string;
}

export function ProgressRing({
	value,
	size = 92,
	strokeWidth = 8,
	color = '#3b82f6',
	label,
}: ProgressRingProps) {
	const clamped = Math.max(0, Math.min(100, Math.round(value)));
	const radius = (size - strokeWidth) / 2;
	const circumference = 2 * Math.PI * radius;
	const offset = circumference - (clamped / 100) * circumference;

	return (
		<div
			className="relative inline-flex shrink-0 items-center justify-center"
			style={{ width: size, height: size }}
		>
			<svg width={size} height={size} className="-rotate-90">
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="transparent"
					stroke="currentColor"
					strokeWidth={strokeWidth}
					className="text-gray-800"
				/>
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="transparent"
					stroke={color}
					strokeWidth={strokeWidth}
					strokeDasharray={circumference}
					strokeDashoffset={offset}
					strokeLinecap="round"
					className="transition-all duration-500 ease-out"
				/>
			</svg>
			<div className="absolute inset-0 flex flex-col items-center justify-center text-center">
				<span className="text-lg font-bold text-white">{clamped}%</span>
				{label && <span className="text-[10px] text-gray-400">{label}</span>}
			</div>
		</div>
	);
}
