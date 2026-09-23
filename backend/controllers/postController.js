const asyncHandler = require("express-async-handler");
const multer = require("multer");
const path = require("path");
const Post = require("../models/Post");

// =====================================
// MULTER FILE UPLOAD
// =====================================

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, "uploads/");
  },

  filename(req, file, cb) {
    cb(
      null,
      `${file.fieldname}-${Date.now()}${path.extname(
        file.originalname
      )}`
    );
  },
});

const upload = multer({
  storage,

  fileFilter(req, file, cb) {
    if (
      file.mimetype === "image/jpeg" ||
      file.mimetype === "image/png" ||
      file.mimetype === "image/jpg"
    ) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Invalid file type. Only JPEG, JPG and PNG are allowed."
        )
      );
    }
  },
});

// =====================================
// CREATE POST
// POST /api/posts
// =====================================

const createPost = [
  upload.single("image"),

  asyncHandler(async (req, res) => {
    const { content } = req.body;

    const image = req.file
      ? `/uploads/${req.file.filename}`
      : null;

    const post = new Post({
      user: req.user._id,
      content,
      image,
    });

    const createdPost = await post.save();

    res.status(201).json(createdPost);
  }),
];

// =====================================
// GET POSTS FROM FOLLOWING USERS
// OR OWN POSTS
// GET /api/posts
// =====================================

const getPosts = asyncHandler(async (req, res) => {
  const user = req.user;

  const following = user.following || [];

  const posts = await Post.find({
    $or: [
      {
        user: {
          $in: following,
        },
      },
      {
        user: user._id,
      },
    ],
  })
    .populate("user", "username profilePicture")
    .populate("comments.user", "username profilePicture")
    .populate("likes", "username");

  res.json(posts);
});

// =====================================
// CREATE COMMENT
// POST /api/posts/:id/comments
// =====================================

const createComment = asyncHandler(async (req, res) => {
  const { content } = req.body;

  const post = await Post.findById(req.params.id);

  if (post) {
    const comment = {
      user: req.user._id,
      content,
    };

    post.comments.push(comment);

    await post.save();

    res.status(201).json({
      message: "Comment Added",
    });
  } else {
    res.status(404);

    throw new Error("Post not found");
  }
});

// =====================================
// GET POST BY ID
// GET /api/posts/:id
// =====================================

const getPostById = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id)
    .populate("user", "username profilePicture")
    .populate("comments.user", "username profilePicture")
    .populate("likes", "username");

  if (post) {
    res.json(post);
  } else {
    res.status(404);

    throw new Error("Post not found");
  }
});

// =====================================
// GET USER POSTS
// GET /api/posts/user/:userId
// =====================================

const getUserPosts = asyncHandler(async (req, res) => {
  const posts = await Post.find({
    user: req.params.userId,
  })
    .populate("user", "username profilePicture")
    .populate("comments.user", "username");

  res.json(posts);
});

// =====================================
// LIKE / UNLIKE POST
// PUT /api/posts/:id/like
// =====================================

const likePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    res.status(404);
    throw new Error("Post not found");
  }

  // =====================================
  // IMPORTANT:
  // Old posts may not have likes field
  // =====================================

  if (!post.likes) {
    post.likes = [];
  }

  console.log("POST LIKES:", post.likes);

  const userId = req.user._id.toString();

  const alreadyLiked = post.likes.some(
    (id) => id.toString() === userId
  );

  if (alreadyLiked) {
    // =====================================
    // UNLIKE
    // =====================================

    post.likes = post.likes.filter(
      (id) => id.toString() !== userId
    );
  } else {
    // =====================================
    // LIKE
    // =====================================

    post.likes.push(req.user._id);
  }

  await post.save();

  res.status(200).json({
    message: alreadyLiked
      ? "Post unliked"
      : "Post liked",

    likes: post.likes,
  });
});

// =====================================
// DELETE POST
// DELETE /api/posts/:id
// =====================================

const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (post) {
    if (
      post.user.toString() !==
      req.user._id.toString()
    ) {
      res.status(401);

      throw new Error(
        "You are not authorized to delete this post"
      );
    }

    await Post.deleteOne({
      _id: req.params.id,
    });

    res.json({
      message: "Post removed",
    });
  } else {
    res.status(404);

    throw new Error("Post not found");
  }
});

// =====================================
// EXPORT
// =====================================

module.exports = {
  createPost,
  getPosts,
  createComment,
  getPostById,
  getUserPosts,
  deletePost,
  likePost,
};