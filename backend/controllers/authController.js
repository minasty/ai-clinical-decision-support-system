const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const pool = require("../db");
const { generateSecret, verifyCode, createOtpAuthUrl, encryptSecret, decryptSecret } = require("../utils/totp");

function accessToken(user) {
    return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "8h" });
}

function publicUser(user) {
    return { id: user.id, full_name: user.full_name, email: user.email, role: user.role };
}

function verifyChallenge(token, purpose) {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.purpose !== purpose || !decoded.id) throw new Error("Invalid authentication challenge");
    return decoded;
}

function isDemoTotpCode(email, code) {
    // Fixed-code acceptance is restricted to one opted-in local development account.
    if (process.env.NODE_ENV !== "development" || process.env.DEMO_TOTP_ENABLED !== "true") return false;
    if (!email || String(email).toLowerCase() !== String(process.env.DEMO_TOTP_EMAIL || "").toLowerCase()) return false;
    const configuredCode = String(process.env.DEMO_TOTP_CODE || "");
    const submittedCode = String(code || "");
    if (!/^\d{6}$/.test(configuredCode) || !/^\d{6}$/.test(submittedCode)) return false;
    return crypto.timingSafeEqual(Buffer.from(configuredCode), Buffer.from(submittedCode));
}

exports.register = async (req, res) => {
    try {
        const { full_name, email, password, role } = req.body;
        if (!full_name || !email || !password) {
            return res.status(400).json({ message: "Full name, email, and password are required." });
        }
        const existingUser = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
        if (existingUser.rows.length > 0) return res.status(400).json({ message: "Email already exists" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `INSERT INTO users (full_name, email, password, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id, full_name, email, role`,
            [full_name, email, hashedPassword, role || "Doctor"]
        );
        res.status(201).json({ message: "User registered successfully", user: result.rows[0] });
    } catch (error) {
        console.error("Registration failed:", error.message);
        res.status(500).json({ message: "Server error" });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        const user = result.rows[0];
        if (!user || !await bcrypt.compare(password || "", user.password)) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        if (user.totp_enabled && user.totp_secret) {
            const challengeToken = jwt.sign(
                { id: user.id, email: user.email, purpose: "totp_login" },
                process.env.JWT_SECRET,
                { expiresIn: "5m" }
            );
            return res.json({ requiresTotp: true, challengeToken });
        }

        // All accounts must enroll before a normal application access token is issued.
        const secret = generateSecret();
        const setupToken = jwt.sign(
            { id: user.id, email: user.email, purpose: "totp_setup", secret },
            process.env.JWT_SECRET,
            { expiresIn: "10m" }
        );
        return res.json({
            requiresTotpSetup: true,
            challengeToken: setupToken,
            otpauthUrl: createOtpAuthUrl(secret, user.email),
            user: publicUser(user),
        });
    } catch (error) {
        console.error("Login failed:", error.message);
        res.status(500).json({ message: "Server error" });
    }
};

exports.verifyTotp = async (req, res) => {
    try {
        const { challengeToken, code } = req.body;
        let challenge;
        try {
            challenge = verifyChallenge(challengeToken, "totp_login");
        } catch (_error) {
            return res.status(401).json({ message: "Authentication challenge is invalid or expired. Please log in again." });
        }
        const result = await pool.query(
            "SELECT id, full_name, email, role, totp_secret, totp_enabled FROM users WHERE id = $1",
            [challenge.id]
        );
        const user = result.rows[0];
        if (!user || !user.totp_enabled || !user.totp_secret) {
            return res.status(401).json({ message: "Invalid authentication code." });
        }
        const secret = decryptSecret(user.totp_secret);
        if (!verifyCode(secret, code) && !isDemoTotpCode(user.email, code)) {
            return res.status(401).json({ message: "Invalid authentication code." });
        }
        return res.json({ message: "Login successful", token: accessToken(user), user: publicUser(user) });
    } catch (error) {
        console.error("Authenticator verification failed:", error.message);
        res.status(500).json({ message: "Server error" });
    }
};

exports.confirmTotpSetup = async (req, res) => {
    try {
        const { challengeToken, code } = req.body;
        let challenge;
        try {
            challenge = verifyChallenge(challengeToken, "totp_setup");
        } catch (_error) {
            return res.status(401).json({ message: "Setup session is invalid or expired. Please log in again." });
        }
        if (!challenge.secret || (!verifyCode(challenge.secret, code) && !isDemoTotpCode(challenge.email, code))) {
            return res.status(401).json({ message: "Invalid authentication code. Check the code and try again." });
        }
        const encryptedSecret = encryptSecret(challenge.secret);
        const result = await pool.query(
            `UPDATE users SET totp_secret = $1, totp_enabled = TRUE
             WHERE id = $2
             RETURNING id, full_name, email, role`,
            [encryptedSecret, challenge.id]
        );
        const user = result.rows[0];
        if (!user) return res.status(401).json({ message: "Account not found." });
        return res.json({ message: "Two-factor authentication enabled", token: accessToken(user), user: publicUser(user) });
    } catch (error) {
        console.error("Authenticator setup failed:", error.message);
        res.status(500).json({ message: "Server error" });
    }
};
