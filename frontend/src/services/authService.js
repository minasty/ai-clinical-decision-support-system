import api from "./api";

/**
 * Register a new user
 * @param {Object} userData
 * @returns {Promise}
 */
export const register = async (userData) => {
    try {
        const response = await api.post("/api/auth/register", userData);
        return response.data;
    } catch (error) {
        throw error.response?.data || {
            message: "Registration failed."
        };
    }
};

/**
 * Login user
 * @param {Object} credentials
 * @returns {Promise}
 */
export const login = async (credentials) => {
    try {
        const response = await api.post("/api/auth/login", credentials);
        return response.data;
    } catch (error) {
        throw error.response?.data || {
            message: "Login failed."
        };
    }
};

export const verifyTotp = async (challengeToken, code) => {
    try {
        const response = await api.post("/api/auth/totp/verify", { challengeToken, code });
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: "Code verification failed." };
    }
};

export const confirmTotpSetup = async (challengeToken, code) => {
    try {
        const response = await api.post("/api/auth/totp/confirm-setup", { challengeToken, code });
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: "Authenticator setup failed." };
    }
};

/**
 * Logout user
 */
export const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
};
