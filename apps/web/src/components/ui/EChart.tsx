import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

export interface EChartProps {
	option: echarts.EChartsOption;
	height?: number;
	ariaLabel: string;
}

export function EChart({ option, height = 280, ariaLabel }: EChartProps) {
	const containerRef = useRef<HTMLDivElement | null>(null);
	const chartRef = useRef<echarts.ECharts | null>(null);

	useEffect(() => {
		const el = containerRef.current;
		if (!el) return;

		const instance = echarts.init(el, undefined, { renderer: 'canvas' });
		chartRef.current = instance;

		const handleResize = () => {
			instance.resize();
		};
		const observer = new ResizeObserver(handleResize);
		observer.observe(el);
		window.addEventListener('resize', handleResize);
		window.addEventListener('orientationchange', handleResize);

		return () => {
			window.removeEventListener('resize', handleResize);
			window.removeEventListener('orientationchange', handleResize);
			observer.disconnect();
			instance.dispose();
			chartRef.current = null;
		};
	}, []);

	useEffect(() => {
		chartRef.current?.setOption(option, { notMerge: true });
	}, [option]);

	return (
		<div
			ref={containerRef}
			role="img"
			aria-label={ariaLabel}
			style={{ height: `${height}px`, width: '100%' }}
		/>
	);
}

