const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    profilePicture: {
      type: String,
      default: "",
    },

    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    following: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    bio: {
      type: String,
      default: "",
    },

    twoFactorAuth: {
      type: Boolean,
      default: false,
    },

    twoFactorAuthSecret: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// =====================================
// Encrypt password before saving
// =====================================
userSchema.pre("save", async function () {
  // Password already hashed
  if (!this.isModified("password")) {
    return;
  }

  const salt = await bcrypt.genSalt(10);

  this.password = await bcrypt.hash(
    this.password,
    salt
  );
});

// =====================================
// Compare entered password with hashed password
// =====================================
userSchema.methods.matchPassword = async function (
  enteredPassword
) {
  return await bcrypt.compare(
    enteredPassword,
    this.password
  );
};

// =====================================
// Create User model
// =====================================
const User = mongoose.model("User", userSchema);

module.exports = User;