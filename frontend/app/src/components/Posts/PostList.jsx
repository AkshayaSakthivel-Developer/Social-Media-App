import React, { useState } from "react";
import {
  Card,
  Button,
  Form,
  Dropdown,
} from "react-bootstrap";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import "bootstrap-icons/font/bootstrap-icons.css";

import Loader from "../Loader";
import Message from "../Message";

function PostList({ posts, fetchPosts }) {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [commentContent, setCommentContent] = useState({});
  const [likedPosts, setLikedPosts] = useState({});

  const userInfo = JSON.parse(
    localStorage.getItem("userInfo") || "{}"
  );

  const handleClose = () => {
    setMessage("");
  };

  // LIKE POST
  const submitLikeHandler = async (postId) => {
    try {
      setError("");

      const config = {
        headers: {
          Authorization: `Bearer ${userInfo.token}`,
        },
      };

      await axios.put(
        `http://localhost:5000/api/posts/${postId}/like`,
        {},
        config
      );

      setLikedPosts((prev) => ({
        ...prev,
        [postId]: !prev[postId],
      }));

      fetchPosts();
    } catch (err) {
      setError(
        err.response?.data?.message || err.message
      );
    }
  };

  // ADD COMMENT
  const submitCommentHandler = async (postId) => {
    if (!commentContent[postId]?.trim()) {
      setError("Comment cannot be empty");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const config = {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userInfo.token}`,
        },
      };

      await axios.post(
        `http://localhost:5000/api/posts/${postId}/comments`,
        {
          content: commentContent[postId],
        },
        config
      );

      setCommentContent({
        ...commentContent,
        [postId]: "",
      });

      setMessage("Comment added!");

      fetchPosts();
    } catch (err) {
      setError(
        err.response?.data?.message || err.message
      );
    } finally {
      setLoading(false);
    }
  };

  // DELETE POST
  const deletePostHandler = async (postId) => {
    const confirmDelete = window.confirm(
      "Are you sure? Indha post-a delete pannava?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      setLoading(true);
      setError("");

      const config = {
        headers: {
          Authorization: `Bearer ${userInfo.token}`,
        },
      };

      await axios.delete(
        `http://localhost:5000/api/posts/${postId}`,
        config
      );

      setMessage("Post deleted!");

      fetchPosts();
    } catch (err) {
      setError(
        err.response?.data?.message || err.message
      );
    } finally {
      setLoading(false);
    }
  };

  // DELETE COMMENT
  const deleteCommentHandler = async (
    postId,
    commentId
  ) => {
    try {
      setError("");

      const config = {
        headers: {
          Authorization: `Bearer ${userInfo.token}`,
        },
      };

      await axios.delete(
        `http://localhost:5000/api/posts/${postId}/comments/${commentId}`,
        config
      );

      fetchPosts();
    } catch (err) {
      setError(
        err.response?.data?.message || err.message
      );
    }
  };

  // START CHAT
  const startChatHandler = async (userId) => {
    try {
      setLoading(true);
      setError("");

      const config = {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userInfo.token}`,
        },
      };

      const { data } = await axios.post(
        "http://localhost:5000/api/chat",
        { userId },
        config
      );

      navigate(`/chat/${data._id}`);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message
      );
    } finally {
      setLoading(false);
    }
  };

  // FORMAT DATE
  const formatDate = (date) => {
    if (!date) {
      return "";
    }

    return new Date(date).toLocaleString();
  };

  return (
    <>
      {loading && <Loader />}

      {/* ERROR MESSAGE */}

      {error && (
        <Message
          variant="danger"
          onClose={() => setError("")}
        >
          {error}
        </Message>
      )}

      {/* SUCCESS MESSAGE */}

      {message && (
        <Message
          variant="success"
          onClose={handleClose}
        >
          {message}
        </Message>
      )}

      {/* POSTS */}

      {posts?.map((post) => (
        <Card
          key={post._id}
          className="mb-3 shadow-sm"
        >
          <Card.Body>

            {/* USER DETAILS */}

            <div className="d-flex justify-content-between align-items-center mb-2">

              <div className="d-flex align-items-center">

                {/* PROFILE IMAGE */}

                <img
                  src={
                    post.user?.profilePicture
                      ? `http://localhost:5000${post.user.profilePicture}`
                      : "https://via.placeholder.com/40"
                  }
                  alt={
                    post.user?.username ||
                    "User"
                  }
                  className="rounded-circle me-2"
                  style={{
                    width: "40px",
                    height: "40px",
                    objectFit: "cover",
                  }}
                />

                {/* USERNAME */}

                <strong>
                  {post.user?.username ||
                    "User"}
                </strong>

                {/* CHAT BUTTON */}

                {post.user?._id !==
                  userInfo._id && (
                  <Button
                    variant="light"
                    size="sm"
                    className="ms-2 border"
                    onClick={() =>
                      startChatHandler(
                        post.user._id
                      )
                    }
                  >
                    <i className="bi bi-chat-dots-fill me-1"></i>
                    Chat
                  </Button>
                )}

              </div>

              {/* DELETE MENU */}

              {userInfo._id ===
                post.user?._id && (
                <Dropdown>

                  <Dropdown.Toggle
                    variant="light"
                    size="sm"
                    className="border-0"
                  >
                    <i className="bi bi-three-dots"></i>
                  </Dropdown.Toggle>

                  <Dropdown.Menu>

                    <Dropdown.Item
                      className="text-danger"
                      onClick={() =>
                        deletePostHandler(
                          post._id
                        )
                      }
                    >
                      <i className="bi bi-trash-fill me-2"></i>
                      Delete
                    </Dropdown.Item>

                  </Dropdown.Menu>

                </Dropdown>
              )}

            </div>

            {/* POST CONTENT */}

            <Card.Text className="mb-2">
              {post.content}
            </Card.Text>

            {/* POST DATE */}

            <div className="text-muted small mb-3">
              Posted at :{" "}
              {formatDate(
                post.createdAt
              )}
            </div>

            {/* POST IMAGE */}

            {post.image && (
              <div className="text-center mb-3">

                <img
                  src={
                    post.image.startsWith(
                      "http"
                    )
                      ? post.image
                      : `http://localhost:5000${post.image}`
                  }
                  alt="Post"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "500px",
                    objectFit: "contain",
                  }}
                />

              </div>
            )}

            {/* LIKE AND COMMENT */}

            <div className="d-flex gap-2 mt-2">

              {/* LIKE */}

              <Button
                variant={
                  likedPosts[post._id]
                    ? "primary"
                    : "outline-primary"
                }
                size="sm"
                onClick={() =>
                  submitLikeHandler(
                    post._id
                  )
                }
              >
                <i className="bi bi-hand-thumbs-up-fill me-1"></i>

                Like (
                {post.likes?.length || 0}
                )
              </Button>

              {/* COMMENT */}

              <Button
                variant="outline-secondary"
                size="sm"
                data-bs-toggle="collapse"
                data-bs-target={`#comments-${post._id}`}
              >
                <i className="bi bi-chat-fill me-1"></i>

                Comment (
                {post.comments?.length || 0}
                )
              </Button>

            </div>

            {/* COMMENTS */}

            <div
              id={`comments-${post._id}`}
              className="collapse mt-3"
            >

              {/* COMMENT FORM */}

              <Form
                onSubmit={(e) => {
                  e.preventDefault();

                  submitCommentHandler(
                    post._id
                  );
                }}
              >

                <Form.Control
                  type="text"
                  placeholder="Write a comment..."
                  value={
                    commentContent[
                      post._id
                    ] || ""
                  }
                  onChange={(e) =>
                    setCommentContent({
                      ...commentContent,
                      [post._id]:
                        e.target.value,
                    })
                  }
                />

                <Button
                  type="submit"
                  variant="primary"
                  className="mt-2 btn-sm"
                >
                  <i className="bi bi-send-fill me-1"></i>
                  Submit Comment
                </Button>

              </Form>

              {/* COMMENT LIST */}

              <div className="mt-3">

                {post.comments?.map(
                  (comment) => (

                    <div
                      key={comment._id}
                      className="d-flex justify-content-between mb-2"
                    >

                      <div>

                        <strong>
                          <i className="bi bi-person-fill me-1"></i>

                          {comment.user
                            ?.username ||
                            "User"}
                        </strong>

                        {" "}

                        {comment.content}

                      </div>

                      {/* DELETE COMMENT */}

                      {(userInfo._id ===
                        comment.user?._id ||
                        userInfo._id ===
                          post.user?._id) && (

                        <Button
                          variant="link"
                          size="sm"
                          className="text-danger p-0"
                          onClick={() =>
                            deleteCommentHandler(
                              post._id,
                              comment._id
                            )
                          }
                        >
                          <i className="bi bi-trash-fill"></i>
                        </Button>

                      )}

                    </div>

                  )
                )}

              </div>

            </div>

          </Card.Body>
        </Card>
      ))}
    </>
  );
}

export default PostList;