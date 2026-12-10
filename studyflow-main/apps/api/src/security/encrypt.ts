import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const NONCE_BYTES = 12; // 96-bit recommended nonce for AES-GCM
const CURRENT_VERSION = 'v1';

function parseHexKey(hexKey: string): Buffer {
	if (!/^[0-9a-fA-F]{64}$/.test(hexKey)) {
		throw new Error('Encryption key must be a 64-character hex string (256-bit)');
	}
	return Buffer.from(hexKey, 'hex');
}

/**
 * Encrypts plaintext using AES-256-GCM with a unique cryptographically random 96-bit nonce.
 * Format: v1:<nonceHex>:<authTagHex>:<ciphertextHex>
 */
export function encryptSecret(plaintext: string, hexKey: string): string {
	const key = parseHexKey(hexKey);
	const nonce = crypto.randomBytes(NONCE_BYTES);
	const cipher = crypto.createCipheriv(ALGORITHM, key, nonce);

	const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
	const authTag = cipher.getAuthTag();

	return `${CURRENT_VERSION}:${nonce.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(payload: string, hexKey: string): string {
	const key = parseHexKey(hexKey);
	const parts = payload.split(':');
	if (parts.length !== 4 || parts[0] !== CURRENT_VERSION) {
		throw new Error('Unsupported or malformed encrypted payload');
	}

	const [, nonceHex, authTagHex, cipherHex] = parts;
	if (!nonceHex || !authTagHex || !cipherHex) {
		throw new Error('Incomplete encrypted payload');
	}

	const nonce = Buffer.from(nonceHex, 'hex');
	const authTag = Buffer.from(authTagHex, 'hex');
	const ciphertext = Buffer.from(cipherHex, 'hex');

	if (nonce.length !== NONCE_BYTES) {
		throw new Error('Invalid AES-GCM nonce length');
	}

	const decipher = crypto.createDecipheriv(ALGORITHM, key, nonce);
	decipher.setAuthTag(authTag);

	const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
	return decrypted.toString('utf8');
}

