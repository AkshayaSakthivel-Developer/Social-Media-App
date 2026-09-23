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

    // Check required fields
    if (!username || !email || !password) {
      return res.status(400).json({
        message: "Please provide username, email and password",
      });
    }

    // Check existing email
    const userExistsEmail = await User.findOne({
      email: email.toLowerCase(),
    });

    if (userExistsEmail) {
      return res.status(400).json({
        message: "Email already exists",
      });
    }

    // Check existing username
    const userExistsUsername = await User.findOne({
      username,
    });

    if (userExistsUsername) {
      return res.status(400).json({
        message: "Username already exists",
      });
    }

    // Create user
    const user = await User.create({
      username,
      email: email.toLowerCase(),
      password,
    });

    // Send response
    res.status(201).json({
      _id: user._id,
      username: user.username,
      email: user.email,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error("Signup Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// ===============================
// LOGIN
// ===============================
exports.login = async (req, res) => {
  try {
    const { email, password, token } = req.body;

    // Check required fields
    if (!email || !password) {
      return res.status(400).json({
        message: "Please provide email and password",
      });
    }

    // Find user
    const user = await User.findOne({
      email: email.toLowerCase(),
    });

    // Check user and password
    if (!user) {
      return res.status(401).json({
        message: "Invalid Credentials",
      });
    }

    const passwordMatch = await user.matchPassword(password);

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid Credentials",
      });
    }

    // ===============================
    // 2FA CHECK
    // ===============================
    if (user.twoFactorAuth === true) {
      if (!token) {
        return res.status(401).json({
          message: "Two-factor authentication token is required",
        });
      }

      const isValidToken = verifyToken(
        user.twoFactorAuthSecret,
        token
      );

      if (!isValidToken) {
        return res.status(401).json({
          message: "Invalid 2FA token",
        });
      }
    }

    // Successful login
    res.status(200).json({
      _id: user._id,
      username: user.username,
      email: user.email,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error("Login Error:", error);

    res.status(500).json({
      message: error.message,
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

    // Generate secret
    const secret = generateSecret();

    // Save secret temporarily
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
      message: error.message,
    });
  }
};

// ===============================
// VERIFY AND ENABLE 2FA
// ===============================
exports.verifyAndEnable2FA = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        message: "2FA token is required",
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

    // Verify authenticator token
    const isValid = verifyToken(
      user.twoFactorAuthSecret,
      token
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
      message: error.message,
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

    // Disable 2FA
    user.twoFactorAuth = false;
    user.twoFactorAuthSecret = null;

    await user.save();

    res.status(200).json({
      message: "2FA disabled successfully",
    });
  } catch (error) {
    console.error("Disable 2FA Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};