import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import { decryptSecret, encryptSecret } from './encrypt.js';

describe('AES-256-GCM credential encryption', () => {
	const key = crypto.randomBytes(32).toString('hex');

	it('generates a unique 96-bit nonce per encryption call', () => {
		const c1 = encryptSecret('MySecretPass123!', key);
		const c2 = encryptSecret('MySecretPass123!', key);

		expect(c1).not.toBe(c2);
		expect(c1.startsWith('v1:')).toBe(true);
		expect(decryptSecret(c1, key)).toBe('MySecretPass123!');
		expect(decryptSecret(c2, key)).toBe('MySecretPass123!');
	});

	it('rejects tampered ciphertexts', () => {
		const payload = encryptSecret('Sensitive', key);
		const parts = payload.split(':');
		const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:ff${parts[3]?.slice(2)}`;
		expect(() => decryptSecret(tampered, key)).toThrow();
	});
});

