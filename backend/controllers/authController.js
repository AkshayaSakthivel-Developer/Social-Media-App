
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const {
  generateSecret,
  verifyToken,
} = require("../utils/twoFactorAuth");

// ===============================
// SIGNUP
// ===============================
exports.signup = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (
      !username?.trim() ||
      !email?.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Please provide username, email and password",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check existing email
    const userExistsEmail = await User.findOne({
      email: normalizedEmail,
    });

    if (userExistsEmail) {
      return res.status(400).json({
        message: "Email already exists",
      });
    }

    // Check existing username
    const userExistsUsername = await User.findOne({
      username: username.trim(),
    });

    if (userExistsUsername) {
      return res.status(400).json({
        message: "Username already exists",
      });
    }

    // Create user
    const user = await User.create({
      username: username.trim(),
      email: normalizedEmail,
      password,
    });

    res.status(201).json({
      _id: user._id,
      username: user.username,
      email: user.email,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error("Signup Error:", error);

    res.status(500).json({
      message: "Signup failed. Please try again.",
    });
  }
};

// ===============================
// LOGIN
// ===============================
exports.login = async (req, res) => {
  try {
    const { email, password, token } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        message: "Please provide email and password",
      });
    }

    // Find user
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid Credentials",
      });
    }

    // Verify password
    const passwordMatch = await user.matchPassword(password);

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid Credentials",
      });
    }

    // Two-Factor Authentication
    if (user.twoFactorAuth === true) {
      const otp = String(token || "").trim();

      if (!/^\d{6}$/.test(otp)) {
        return res.status(401).json({
          message: "Please provide a valid 6-digit 2FA token",
        });
      }

      if (!user.twoFactorAuthSecret) {
        return res.status(401).json({
          message: "Two-factor authentication is not configured properly",
        });
      }

      const isValidToken = verifyToken(
        user.twoFactorAuthSecret,
        otp
      );

      if (!isValidToken) {
        return res.status(401).json({
          message: "Invalid 2FA token",
        });
      }
    }

    // Login successful
    res.status(200).json({
      _id: user._id,
      username: user.username,
      email: user.email,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error("Login Error:", error);

    res.status(500).json({
      message: "Login failed. Please try again.",
    });
  }
};

// ===============================
// ENABLE 2FA
// ===============================
exports.enableTwoFactorAuth = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Generate new 2FA secret
    const secret = generateSecret();

    if (!secret.base32 || !secret.otpauth_url) {
      throw new Error("Unable to generate 2FA secret");
    }

    // Save secret
    user.twoFactorAuthSecret = secret.base32;

    await user.save();

    res.status(200).json({
      secret: secret.base32,
      otpauth_url: secret.otpauth_url,
      message: "Scan QR with Google Authenticator",
    });
  } catch (error) {
    console.error("Enable 2FA Error:", error);

    res.status(500).json({
      message: "Unable to enable two-factor authentication",
    });
  }
};

// ===============================
// VERIFY AND ENABLE 2FA
// ===============================
exports.verifyAndEnable2FA = async (req, res) => {
  try {
    const { token } = req.body;

    const otp = String(token || "").trim();

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        message: "Please enter a valid 6-digit OTP",
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (!user.twoFactorAuthSecret) {
      return res.status(404).json({
        message: "No 2FA secret found. Please generate again.",
      });
    }

    // Verify OTP
    const isValid = verifyToken(
      user.twoFactorAuthSecret,
      otp
    );

    if (!isValid) {
      return res.status(400).json({
        message: "Invalid 2FA token",
      });
    }

    // Enable 2FA
    user.twoFactorAuth = true;

    await user.save();

    res.status(200).json({
      message: "Two-factor authentication is enabled",
    });
  } catch (error) {
    console.error("Verify 2FA Error:", error);

    res.status(500).json({
      message: "Unable to verify two-factor authentication",
    });
  }
};

// ===============================
// DISABLE 2FA
// ===============================
exports.disableTwoFactorAuth = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Disable 2FA and clear secret
    user.twoFactorAuth = false;
    user.twoFactorAuthSecret = null;

    await user.save();

    res.status(200).json({
      message: "2FA disabled successfully",
    });
  } catch (error) {
    console.error("Disable 2FA Error:", error);

    res.status(500).json({
      message: "Unable to disable two-factor authentication",
    });
  }
};
