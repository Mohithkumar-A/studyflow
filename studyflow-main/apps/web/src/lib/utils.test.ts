import { describe, expect, it } from 'vitest';
import { cn, timeAgo } from './utils';

describe('web utils', () => {
	it('merges tailwind class names cleanly', () => {
		expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
	});

	it('formats relative timestamps', () => {
		expect(timeAgo(null)).toBe('Never');
		expect(timeAgo(new Date().toISOString())).toBe('Just now');
	});
});

