const JWT_SECRET="AKSHU@1234+&*%^&%^@%SSAS"
const jwt = require("jsonwebtoken");

const generateToken = (id) => {
  return jwt.sign({ id },JWT_SECRET, {
    expiresIn: '30d',
  });
};

module.exports = generateToken;