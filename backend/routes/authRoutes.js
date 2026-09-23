const express = require('express');
const { 
  signup, 
  login, 
  enableTwoFactorAuth, 
  verifyAndEnable2FA,
  disableTwoFactorAuth 
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);

// 2FA routes - all protected
router.post("/enable-2fa", protect, enableTwoFactorAuth);
router.post("/verify-2fa", protect, verifyAndEnable2FA);
router.post("/disable-2fa", protect, disableTwoFactorAuth);

module.exports = router;