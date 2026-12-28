const express = require("express");

const router = express.Router();

const authController = require("../controllers/authController");

router.post("/register", authController.register);

router.post("/login", authController.login);

router.post("/totp/verify", authController.verifyTotp);

router.post("/totp/confirm-setup", authController.confirmTotpSetup);

module.exports = router;
