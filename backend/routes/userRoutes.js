const express = require("express");

const { protect } = require("../middleware/authMiddleware");

const {
  uploadProfilePicture,
} = require("../middleware/uploadMiddleware");

const {
  getUserProfile,
  updateUserProfile,
  searchUsers,
  followUser,
  unfollowUser,
} = require("../controllers/userController");

const router = express.Router();

// Profile
router
  .route("/profile")
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

// Profile picture upload
router
  .route("/profile/upload")
  .post(
    protect,
    ...uploadProfilePicture,
    updateUserProfile
  );

// Search users
router
  .route("/search")
  .get(protect, searchUsers);

// Follow user
router
  .route("/follow/:id")
  .post(protect, followUser);

// Unfollow user
router
  .route("/unfollow/:id")
  .post(protect, unfollowUser);

module.exports = router;