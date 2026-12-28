const crypto = require("crypto");

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function encodeBase32(buffer) {
    let bits = 0;
    let value = 0;
    let output = "";

    for (const byte of buffer) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    return output;
}

function decodeBase32(input) {
    let bits = 0;
    let value = 0;
    const output = [];
    for (const character of input.toUpperCase().replace(/=+$/g, "")) {
        const index = BASE32_ALPHABET.indexOf(character);
        if (index < 0) throw new Error("Invalid TOTP secret");
        value = (value << 5) | index;
        bits += 5;
        if (bits >= 8) {
            output.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }
    return Buffer.from(output);
}

function generateSecret() {
    return encodeBase32(crypto.randomBytes(20));
}

function codeAt(secret, counter) {
    const counterBuffer = Buffer.alloc(8);
    counterBuffer.writeBigUInt64BE(BigInt(counter));
    const digest = crypto.createHmac("sha1", decodeBase32(secret)).update(counterBuffer).digest();
    const offset = digest[digest.length - 1] & 0x0f;
    const binary = digest.readUInt32BE(offset) & 0x7fffffff;
    return String(binary % 1000000).padStart(6, "0");
}

function verifyCode(secret, code, now = Date.now()) {
    if (!/^\d{6}$/.test(String(code || ""))) return false;
    const currentCounter = Math.floor(now / 1000 / 30);
    for (const drift of [-1, 0, 1]) {
        const expected = Buffer.from(codeAt(secret, currentCounter + drift));
        const actual = Buffer.from(String(code));
        if (crypto.timingSafeEqual(expected, actual)) return true;
    }
    return false;
}

function createOtpAuthUrl(secret, email) {
    const label = encodeURIComponent(`AI Clinical Decision Support:${email}`);
    const params = new URLSearchParams({
        secret,
        issuer: "AI Clinical Decision Support",
        algorithm: "SHA1",
        digits: "6",
        period: "30",
    });
    return `otpauth://totp/${label}?${params.toString()}`;
}

function encryptionKey() {
    const configured = process.env.TOTP_ENCRYPTION_KEY;
    if (!configured) throw new Error("TOTP_ENCRYPTION_KEY is required");
    const key = /^[a-f0-9]{64}$/i.test(configured)
        ? Buffer.from(configured, "hex")
        : Buffer.from(configured, "base64");
    if (key.length !== 32) throw new Error("TOTP_ENCRYPTION_KEY must be 32 bytes (base64 or 64 hex characters)");
    return key;
}

function encryptSecret(secret) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
    return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString("base64url")).join(".");
}

function decryptSecret(value) {
    const [ivPart, tagPart, ciphertextPart] = String(value).split(".");
    if (!ivPart || !tagPart || !ciphertextPart) throw new Error("Invalid encrypted TOTP secret");
    const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivPart, "base64url"));
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
    return Buffer.concat([
        decipher.update(Buffer.from(ciphertextPart, "base64url")),
        decipher.final(),
    ]).toString("utf8");
}

module.exports = { generateSecret, verifyCode, createOtpAuthUrl, encryptSecret, decryptSecret };
