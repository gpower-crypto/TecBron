/**
 * Encryption Utility
 *
 * Encrypts sensitive data (Figma OAuth tokens) before storing in database.
 * Uses AES-256-GCM for authenticated encryption.
 */

import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY; // 32-byte hex key (64 hex chars)
const ALGORITHM = 'aes-256-gcm';

if (!ENCRYPTION_KEY || ENCRYPTION_KEY.length !== 64) {
    console.warn('⚠️  ENCRYPTION_KEY not set or invalid length. Token encryption disabled.');
}

/**
 * Encrypt a string using AES-256-GCM
 *
 * @param text - Plain text to encrypt
 * @returns Encrypted string in format: iv:authTag:ciphertext
 */
export function encrypt(text: string): string {
    if (!ENCRYPTION_KEY) {
        console.warn('⚠️  Encryption key missing. Storing token unencrypted (NOT RECOMMENDED).');
        return text; // Fallback: store unencrypted if key missing
    }

    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(
        ALGORITHM,
        Buffer.from(ENCRYPTION_KEY, 'hex'),
        iv
    );

    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    // Format: iv:authTag:ciphertext
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt a string encrypted with encrypt()
 *
 * @param encryptedData - Encrypted string in format: iv:authTag:ciphertext
 * @returns Decrypted plain text
 */
export function decrypt(encryptedData: string): string {
    if (!ENCRYPTION_KEY) {
        console.warn('⚠️  Encryption key missing. Assuming token is unencrypted.');
        return encryptedData; // Fallback: assume unencrypted if key missing
    }

    // Check if data is encrypted (contains colons)
    if (!encryptedData.includes(':')) {
        console.warn('⚠️  Token appears unencrypted (no colons). Returning as-is.');
        return encryptedData;
    }

    const [ivHex, authTagHex, encrypted] = encryptedData.split(':');

    const decipher = crypto.createDecipheriv(
        ALGORITHM,
        Buffer.from(ENCRYPTION_KEY, 'hex'),
        Buffer.from(ivHex, 'hex')
    );

    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
}

/**
 * Check if a string is encrypted
 *
 * @param data - String to check
 * @returns true if data appears to be encrypted
 */
export function isEncrypted(data: string): boolean {
    // Encrypted format: iv:authTag:ciphertext (3 parts separated by colons)
    const parts = data.split(':');
    return parts.length === 3 && parts[0].length === 32 && parts[1].length === 32;
}
