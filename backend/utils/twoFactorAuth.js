
const speakeasy = require("speakeasy");

// Generate 2FA Secret
const generateSecret = () => {
  return speakeasy.generateSecret({
    length: 20,
    name: "Social Media App",
    issuer: "Social Media App",
  });
};

// Verify OTP Token
const verifyToken = (secret, token) => {
  if (!secret || !token) {
    return false;
  }

  const cleanSecret = String(secret).trim().replace(/\s/g, "");
  const cleanToken = String(token).trim();

  if (!/^\d{6}$/.test(cleanToken)) {
    return false;
  }

  const result = speakeasy.totp.verify({
    secret: cleanSecret,
    encoding: "base32",
    token: cleanToken,
    step: 30,
    digits: 6,
    window: 1,
    algorithm: "sha1",
  });

  // console.log("2FA verification result:", result);

  return result;
};

module.exports = {
  generateSecret,
  verifyToken,
};
