const asyncHandler = require("express-async-handler");
const User = require("../models/User");

// 1. GET PROFILE
const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    "followers following"
  );

  if (user) {
    res.json(user);
  } else {
    res.status(404);
    throw new Error("User is not found");
  }
});

// 2. UPDATE PROFILE
const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error("User is not found");
  }

  user.username = req.body.username || user.username;
  user.email = req.body.email || user.email;

  if (req.body.password) {
    user.password = req.body.password;
  }

  // Profile picture upload
  if (req.file) {
    user.profilePicture = `/uploads/${req.file.filename}`;
  }

  const updatedUser = await user.save();

  res.json({
    _id: updatedUser._id,
    username: updatedUser.username,
    email: updatedUser.email,
    profilePicture: updatedUser.profilePicture,
    followers: updatedUser.followers,
    following: updatedUser.following,
    twoFactorAuth: updatedUser.twoFactorAuth,
  });
});

// 3. SEARCH USERS
const searchUsers = asyncHandler(async (req, res) => {
  const keyword = req.query.keyword
    ? {
        username: {
          $regex: req.query.keyword,
          $options: "i",
        },
      }
    : {};

  const users = await User.find({
    ...keyword,
    _id: { $ne: req.user._id },
  }).select("-password -twoFactorAuthSecret");

  res.json(users);
});

// 4. FOLLOW USER
const followUser = asyncHandler(async (req, res) => {
  const userToFollow = await User.findById(req.params.id);
  const currentUser = await User.findById(req.user._id);

  if (!userToFollow || !currentUser) {
    res.status(404);
    throw new Error("User not found");
  }

  // Cannot follow yourself
  if (
    userToFollow._id.toString() ===
    currentUser._id.toString()
  ) {
    res.status(400);
    throw new Error("You cannot follow yourself");
  }

  // Check already following
  const alreadyFollowing = currentUser.following.some(
    (id) => id.toString() === userToFollow._id.toString()
  );

  if (alreadyFollowing) {
    return res.json({
      message: "Already following this user",
    });
  }

  // Add to following
  currentUser.following.push(userToFollow._id);

  // Add to followers
  userToFollow.followers.push(currentUser._id);

  await currentUser.save();
  await userToFollow.save();

  res.json({
    message: "User Followed",
    followingCount: currentUser.following.length,
    followersCount: userToFollow.followers.length,
  });
});

// 5. UNFOLLOW USER
const unfollowUser = asyncHandler(async (req, res) => {
  const userToUnfollow = await User.findById(req.params.id);
  const currentUser = await User.findById(req.user._id);

  if (!userToUnfollow || !currentUser) {
    res.status(404);
    throw new Error("User not found");
  }

  const isFollowing = currentUser.following.some(
    (id) => id.toString() === userToUnfollow._id.toString()
  );

  if (!isFollowing) {
    return res.json({
      message: "You are not following this user",
    });
  }

  // Remove from following
  currentUser.following =
    currentUser.following.filter(
      (id) =>
        id.toString() !== userToUnfollow._id.toString()
    );

  // Remove from followers
  userToUnfollow.followers =
    userToUnfollow.followers.filter(
      (id) =>
        id.toString() !== currentUser._id.toString()
    );

  await currentUser.save();
  await userToUnfollow.save();

  res.json({
    message: "User Unfollowed",
    followingCount: currentUser.following.length,
    followersCount: userToUnfollow.followers.length,
  });
});

module.exports = {
  getUserProfile,
  updateUserProfile,
  searchUsers,
  followUser,
  unfollowUser,
};