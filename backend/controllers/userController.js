
const asyncHandler = require("express-async-handler");
const User = require("../models/User");

// ===============================
// 1. GET PROFILE
// ===============================
const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .select("-password -twoFactorAuthSecret")
    .populate("followers", "username profilePicture")
    .populate("following", "username profilePicture");

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  res.json(user);
});

// ===============================
// 2. UPDATE PROFILE
// ===============================
const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  const { username, email, password } = req.body;

  // Update username
  if (typeof username === "string" && username.trim()) {
    const newUsername = username.trim();

    const usernameExists = await User.findOne({
      username: newUsername,
      _id: { $ne: user._id },
    });

    if (usernameExists) {
      res.status(400);
      throw new Error("Username already exists");
    }

    user.username = newUsername;
  }

  // Update email
  if (typeof email === "string" && email.trim()) {
    const newEmail = email.trim().toLowerCase();

    const emailExists = await User.findOne({
      email: newEmail,
      _id: { $ne: user._id },
    });

    if (emailExists) {
      res.status(400);
      throw new Error("Email already exists");
    }

    user.email = newEmail;
  }

  // Update password
  if (password) {
    user.password = password;
  }

  // Update profile picture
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

// ===============================
// 3. SEARCH USERS
// ===============================
const searchUsers = asyncHandler(async (req, res) => {
  const keyword = req.query.keyword?.trim();

  const query = {
    _id: { $ne: req.user._id },
  };

  if (keyword) {
    const escapedKeyword = keyword.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    query.username = {
      $regex: escapedKeyword,
      $options: "i",
    };
  }

  const users = await User.find(query)
    .select("-password -twoFactorAuthSecret")
    .limit(50);

  res.json(users);
});

// ===============================
// 4. FOLLOW USER
// ===============================
const followUser = asyncHandler(async (req, res) => {
  const userToFollow = await User.findById(req.params.id);
  const currentUser = await User.findById(req.user._id);

  if (!userToFollow || !currentUser) {
    res.status(404);
    throw new Error("User not found");
  }

  // Cannot follow yourself
  if (userToFollow._id.equals(currentUser._id)) {
    res.status(400);
    throw new Error("You cannot follow yourself");
  }

  // Check existing follow
  const alreadyFollowing = currentUser.following.some(
    (id) => id.toString() === userToFollow._id.toString()
  );

  if (alreadyFollowing) {
    return res.json({
      message: "Already following this user",
      followingCount: currentUser.following.length,
      followersCount: userToFollow.followers.length,
    });
  }

  currentUser.following.push(userToFollow._id);
  userToFollow.followers.push(currentUser._id);

  await currentUser.save();
  await userToFollow.save();

  res.json({
    message: "User Followed",
    followingCount: currentUser.following.length,
    followersCount: userToFollow.followers.length,
  });
});

// ===============================
// 5. UNFOLLOW USER
// ===============================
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
      followingCount: currentUser.following.length,
      followersCount: userToUnfollow.followers.length,
    });
  }

  currentUser.following = currentUser.following.filter(
    (id) => id.toString() !== userToUnfollow._id.toString()
  );

  userToUnfollow.followers = userToUnfollow.followers.filter(
    (id) => id.toString() !== currentUser._id.toString()
  );

  await currentUser.save();
  await userToUnfollow.save();

  res.json({
    message: "User Unfollowed",
    followingCount: currentUser.following.length,
    followersCount: userToUnfollow.followers.length,
  });
});

// ===============================
// EXPORTS
// ===============================
module.exports = {
  getUserProfile,
  updateUserProfile,
  searchUsers,
  followUser,
  unfollowUser,
};
