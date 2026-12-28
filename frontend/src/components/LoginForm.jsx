import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";

import { login as loginService, verifyTotp, confirmTotpSetup } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import "./LoginForm.css";

function LoginForm() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [formData, setFormData] = useState({ email: "", password: "" });
    const [phase, setPhase] = useState("password");
    const [challengeToken, setChallengeToken] = useState("");
    const [otpAuthUrl, setOtpAuthUrl] = useState("");
    const [code, setCode] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (event) => setFormData({ ...formData, [event.target.name]: event.target.value });

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();
        setError("");
        if (!formData.email || !formData.password) {
            setError("Email and password are required.");
            return;
        }
        try {
            setLoading(true);
            const response = await loginService(formData);
            setChallengeToken(response.challengeToken);
            if (response.requiresTotpSetup) {
                setOtpAuthUrl(response.otpauthUrl);
                setPhase("setup");
            } else if (response.requiresTotp) {
                setPhase("verify");
            }
        } catch (requestError) {
            setError(requestError.message || "Login failed.");
        } finally {
            setLoading(false);
        }
    };

    const handleCodeSubmit = async (event) => {
        event.preventDefault();
        setError("");
        if (!/^\d{6}$/.test(code)) {
            setError("Enter the six-digit code shown in Google Authenticator.");
            return;
        }
        try {
            setLoading(true);
            const response = phase === "setup"
                ? await confirmTotpSetup(challengeToken, code)
                : await verifyTotp(challengeToken, code);
            login(response.user, response.token);
            navigate("/dashboard");
        } catch (requestError) {
            setError(requestError.message || "Code verification failed.");
        } finally {
            setLoading(false);
        }
    };

    const restartLogin = () => {
        setPhase("password");
        setCode("");
        setChallengeToken("");
        setError("");
    };

    return (
        <div className="login-card">
            <h2>AI CLINICAL DECISION SUPPORT SYSTEM</h2>
            <p className="login-subtitle">
                {phase === "password" && "Login to your account"}
                {phase === "setup" && "Set up Google Authenticator"}
                {phase === "verify" && "Verify your sign-in"}
            </p>

            {error && <div className="error-message" role="alert">{error}</div>}

            {phase === "password" && (
                <form onSubmit={handlePasswordSubmit}>
                    <div className="form-group">
                        <label htmlFor="login-email">Email Address</label>
                        <input id="login-email" type="email" name="email" autoComplete="username"
                            value={formData.email} onChange={handleChange} placeholder="Enter your email" required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="login-password">Password</label>
                        <input id="login-password" type="password" name="password" autoComplete="current-password"
                            value={formData.password} onChange={handleChange} placeholder="Enter your password" required />
                    </div>
                    <button className="login-button" type="submit" disabled={loading}>
                        {loading ? "Checking..." : "Continue"}
                    </button>
                </form>
            )}

            {phase === "setup" && (
                <form onSubmit={handleCodeSubmit}>
                    <p className="two-factor-instructions">In Google Authenticator, tap +, choose “Scan a QR code,” then scan this code. Enter the six-digit code to finish setup.</p>
                    <div className="totp-qr" aria-label="Authenticator enrollment QR code">
                        <QRCodeSVG value={otpAuthUrl} size={220} level="M" includeMargin />
                    </div>
                    <div className="form-group">
                        <label htmlFor="totp-code">Authenticator code</label>
                        <input id="totp-code" type="text" inputMode="numeric" autoComplete="one-time-code"
                            pattern="[0-9]{6}" maxLength={6} value={code}
                            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                            placeholder="6-digit code" required />
                    </div>
                    <button className="login-button" type="submit" disabled={loading}>
                        {loading ? "Enabling..." : "Enable two-factor authentication"}
                    </button>
                    <button className="two-factor-back" type="button" onClick={restartLogin}>Start over</button>
                </form>
            )}

            {phase === "verify" && (
                <form onSubmit={handleCodeSubmit}>
                    <p className="two-factor-instructions">Enter the current six-digit code from Google Authenticator to finish signing in.</p>
                    <div className="form-group">
                        <label htmlFor="totp-code">Authenticator code</label>
                        <input id="totp-code" type="text" inputMode="numeric" autoComplete="one-time-code"
                            pattern="[0-9]{6}" maxLength={6} value={code}
                            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                            placeholder="6-digit code" required autoFocus />
                    </div>
                    <button className="login-button" type="submit" disabled={loading}>
                        {loading ? "Verifying..." : "Verify and log in"}
                    </button>
                    <button className="two-factor-back" type="button" onClick={restartLogin}>Back to login</button>
                </form>
            )}
        </div>
    );
}

export default LoginForm;
