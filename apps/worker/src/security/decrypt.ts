import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const NONCE_BYTES = 12;

export function decryptPortalSecret(payload: string, hexKey: string): string {
	if (!/^[0-9a-fA-F]{64}$/.test(hexKey)) {
		throw new Error('Invalid PORTAL_ENCRYPT_KEY');
	}
	const key = Buffer.from(hexKey, 'hex');
	const parts = payload.split(':');
	if (parts.length !== 4 || parts[0] !== 'v1') {
		throw new Error('Unsupported encrypted credential version');
	}

	const [, nonceHex, authTagHex, cipherHex] = parts;
	if (!nonceHex || !authTagHex || !cipherHex) {
		throw new Error('Malformed encrypted credential');
	}

	const nonce = Buffer.from(nonceHex, 'hex');
	if (nonce.length !== NONCE_BYTES) {
		throw new Error('Invalid nonce length');
	}

	const decipher = crypto.createDecipheriv(ALGORITHM, key, nonce);
	decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));

	return Buffer.concat([
		decipher.update(Buffer.from(cipherHex, 'hex')),
		decipher.final(),
	]).toString('utf8');
}

