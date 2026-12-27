
import React, { useEffect, useState } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Form,
  Accordion,
  Image,
} from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import QRCode from "qrcode";

import "bootstrap-icons/font/bootstrap-icons.css";

import Loader from "../components/Loader";
import Message from "../components/Message";
import PostList from "../components/Posts/PostList";
import API_BASE_URL from "../config/api";

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState({});

  // 2FA
  const [qrCode, setQrCode] = useState("");
  const [token, setToken] = useState("");

  // Loading
  const [loading, setLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);

  // Profile picture
  const [selectedFile, setSelectedFile] = useState(null);

  // Messages
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Search
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  // Posts
  const [myPosts, setMyPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(false);

  // Build profile image URL
  const getImageUrl = (imagePath) => {
    if (!imagePath) {
      return "https://via.placeholder.com/100";
    }

    if (
      imagePath.startsWith("http://") ||
      imagePath.startsWith("https://")
    ) {
      return imagePath;
    }

    return `${API_BASE_URL}${imagePath}`;
  };

  // Authentication config
  const getAuthConfig = () => ({
    headers: {
      Authorization: `Bearer ${user.token}`,
    },
  });

  // Get user
  useEffect(() => {
    const userInfo = localStorage.getItem("userInfo");

    if (!userInfo) {
      navigate("/login");
      return;
    }

    try {
      const parsedUser = JSON.parse(userInfo);
      setUser(parsedUser);
    } catch (err) {
      console.error("Invalid userInfo:", err);
      localStorage.removeItem("userInfo");
      navigate("/login");
    }
  }, [navigate]);

  // Get my posts
  const fetchMyPosts = async () => {
    try {
      setPostsLoading(true);
      setError("");

      if (!user.token) {
        return;
      }

      const { data } = await axios.get(
        `${API_BASE_URL}/api/posts`,
        getAuthConfig()
      );

      const ownPosts = Array.isArray(data)
        ? data.filter(
            (post) =>
              post.user?._id?.toString() ===
              user._id?.toString()
          )
        : [];

      setMyPosts(ownPosts);
    } catch (err) {
      console.error("Get My Posts Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load your posts."
      );
    } finally {
      setPostsLoading(false);
    }
  };

  useEffect(() => {
    if (user.token) {
      fetchMyPosts();
    }
  }, [user.token]);

  // Enable 2FA
  const enable2FA = async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");
      setQrCode("");
      setToken("");

      if (!user.token) {
        setError("Please login again.");
        navigate("/login");
        return;
      }

      const config = {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.post(
        `${API_BASE_URL}/api/auth/enable-2fa`,
        {},
        config
      );

      if (data.otpauth_url) {
        const qrImage = await QRCode.toDataURL(
          data.otpauth_url
        );

        setQrCode(qrImage);
      } else {
        setError("QR code information was not received.");
        return;
      }

      setMessage(
        "Scan the QR code using Google Authenticator."
      );

      // Do not save the 2FA secret in localStorage.
    } catch (err) {
      console.error("Enable 2FA Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to enable 2FA."
      );
    } finally {
      setLoading(false);
    }
  };

  // OTP input
  const handleTokenChange = (e) => {
    const value = e.target.value
      .replace(/\D/g, "")
      .slice(0, 6);

    setToken(value);
    setError("");
  };

  // Verify 2FA
  const verify2FA = async (e) => {
    e.preventDefault();

    if (token.length !== 6) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setVerifyLoading(true);
      setError("");
      setMessage("");

      const config = {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.post(
        `${API_BASE_URL}/api/auth/verify-2fa`,
        { token },
        config
      );

      setMessage(
        data.message ||
          "Two-factor authentication enabled."
      );

      const updatedUser = {
        ...user,
        twoFactorAuth: true,
      };

      setUser(updatedUser);

      localStorage.setItem(
        "userInfo",
        JSON.stringify(updatedUser)
      );

      setToken("");
      setQrCode("");
    } catch (err) {
      console.error("Verify 2FA Error:", err);

      setError(
        err.response?.data?.message ||
          "Invalid OTP. Please try again."
      );
    } finally {
      setVerifyLoading(false);
    }
  };

  // Select profile picture
  const handleFileChange = (e) => {
    const file = e.target.files[0];

    if (!file) {
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setError("");
    setMessage("");
  };

  // Upload profile picture
  const uploadProfilePicture = async () => {
    if (!selectedFile) {
      setError("Please select a profile picture.");
      return;
    }

    if (!user.token) {
      setError("Please login again.");
      navigate("/login");
      return;
    }

    try {
      setError("");
      setMessage("");

      const formData = new FormData();

      formData.append(
        "profilePicture",
        selectedFile
      );

      const config = {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.post(
        `${API_BASE_URL}/api/users/profile/upload`,
        formData,
        config
      );

      const updatedUser = {
        ...user,
        profilePicture: data.profilePicture,
      };

      setUser(updatedUser);

      localStorage.setItem(
        "userInfo",
        JSON.stringify(updatedUser)
      );

      setMessage(
        "Profile picture uploaded successfully!"
      );

      setSelectedFile(null);
    } catch (err) {
      console.error("Profile Picture Upload Error:", err);

      setError(
        err.response?.data?.message ||
          "Profile picture upload failed."
      );
    }
  };

  // Search users
  const searchUsers = async (e) => {
    e.preventDefault();

    const keyword = search.trim();

    if (!keyword) {
      setSearchResults([]);
      setSearched(false);
      setError("");
      return;
    }

    if (!user.token) {
      setError("Please login again.");
      navigate("/login");
      return;
    }

    try {
      setSearchLoading(true);
      setSearched(true);
      setError("");
      setMessage("");
      setSearchResults([]);

      const response = await axios.get(
        `${API_BASE_URL}/api/users/search?keyword=${encodeURIComponent(
          keyword
        )}`,
        getAuthConfig()
      );

      if (Array.isArray(response.data)) {
        setSearchResults(response.data);
      } else {
        setSearchResults([]);
      }
    } catch (err) {
      console.error("Search Users Error:", err);

      setSearchResults([]);

      setError(
        err.response?.data?.message ||
          "Unable to search users."
      );
    } finally {
      setSearchLoading(false);
    }
  };

  // Refresh current user profile
  const refreshUserProfile = async () => {
    const { data } = await axios.get(
      `${API_BASE_URL}/api/users/profile`,
      getAuthConfig()
    );

    const updatedUser = {
      ...user,
      ...data,
    };

    setUser(updatedUser);

    localStorage.setItem(
      "userInfo",
      JSON.stringify(updatedUser)
    );
  };

  // Follow user
  const followUser = async (userId) => {
    try {
      setError("");
      setMessage("");

      const { data } = await axios.post(
        `${API_BASE_URL}/api/users/follow/${userId}`,
        {},
        getAuthConfig()
      );

      setMessage(
        data.message ||
          "User followed successfully!"
      );

      await refreshUserProfile();
    } catch (err) {
      console.error("Follow User Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to follow user."
      );
    }
  };

  // Unfollow user
  const unfollowUser = async (userId) => {
    try {
      setError("");
      setMessage("");

      if (!user.token) {
        setError("Please login again.");
        navigate("/login");
        return;
      }

      const { data } = await axios.post(
        `${API_BASE_URL}/api/users/unfollow/${userId}`,
        {},
        getAuthConfig()
      );

      setMessage(
        data.message ||
          "User unfollowed successfully!"
      );

      await refreshUserProfile();
    } catch (err) {
      console.error("Unfollow User Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to unfollow user."
      );
    }
  };

  // Chat
  const chatHandler = async (userId) => {
    try {
      setLoading(true);
      setError("");

      if (!user.token) {
        setError("Please login again.");
        navigate("/login");
        return;
      }

      const config = {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.post(
        `${API_BASE_URL}/api/chat`,
        { userId },
        config
      );

      navigate(`/chat/${data._id}`);
    } catch (err) {
      console.error("Chat Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to start chat."
      );
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const logoutHandler = () => {
    localStorage.removeItem("userInfo");
    navigate("/login");
  };

  // Profile image
  const profileImage = getImageUrl(
    user.profilePicture
  );

  // Followers / Following
  const followers = user.followers || [];
  const following = user.following || [];

  return (
    <Container className="mt-4">
      <Row>
        {/* LEFT PROFILE */}
        <Col md={5} className="mb-4">
          <Card>
            <Card.Body>
              <div
                className="text-center mb-2"
                style={{
                  backgroundColor: "#edf2f2",
                  padding: "4px",
                }}
              >
                <h3 className="mb-0">
                  <i className="bi bi-person-fill me-2"></i>
                  Welcome
                </h3>
              </div>

              {/* PROFILE PICTURE */}
              <div className="text-center mb-2">
                <Image
                  src={profileImage}
                  roundedCircle
                  style={{
                    width: "100px",
                    height: "100px",
                    objectFit: "cover",
                    backgroundColor: "#999",
                  }}
                  onError={(e) => {
                    e.target.src =
                      "https://via.placeholder.com/100";
                  }}
                />
              </div>

              {/* FILE SELECT */}
              <Form className="mb-2">
                <Form.Control
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                />
              </Form>

              {/* UPLOAD */}
              <Button
                variant="secondary"
                size="sm"
                className="mb-3"
                onClick={uploadProfilePicture}
                disabled={!selectedFile}
              >
                <i className="bi bi-upload me-1"></i>
                Upload/Edit Profile Picture
              </Button>

              {/* USERNAME */}
              <div
                className="p-2"
                style={{ backgroundColor: "#edf2f2" }}
              >
                <strong>
                  <i className="bi bi-person-fill me-1"></i>
                  Username:
                </strong>

                <span className="float-end">
                  {user.username || "Not available"}
                </span>
              </div>

              {/* EMAIL */}
              <div
                className="p-2 mb-3"
                style={{ backgroundColor: "#edf2f2" }}
              >
                <strong>
                  <i className="bi bi-envelope-fill me-1"></i>
                  Email:
                </strong>

                <span className="float-end">
                  {user.email || "Not available"}
                </span>
              </div>

              {/* 2FA */}
              <Accordion>
                <Accordion.Item eventKey="0">
                  <Accordion.Header>
                    <i className="bi bi-shield-lock-fill me-2"></i>
                    Enable 2FA
                  </Accordion.Header>

                  <Accordion.Body>
                    {!user.twoFactorAuth ? (
                      <>
                        {!qrCode && (
                          <Button
                            variant="primary"
                            className="w-100"
                            onClick={enable2FA}
                            disabled={loading}
                          >
                            <i className="bi bi-qr-code me-1"></i>
                            {loading
                              ? "Generating QR Code..."
                              : "Generate QR Code"}
                          </Button>
                        )}

                        {qrCode && (
                          <div className="text-center">
                            <img
                              src={qrCode}
                              alt="Authentication QR Code"
                              style={{
                                width: "200px",
                                height: "200px",
                              }}
                            />

                            <p className="mt-2">
                              Scan using Google Authenticator.
                            </p>

                            <Form
                              onSubmit={verify2FA}
                              className="mt-3"
                            >
                              <Form.Control
                                type="text"
                                value={token}
                                onChange={handleTokenChange}
                                placeholder="Enter 6-digit OTP"
                                maxLength={6}
                              />

                              <Button
                                type="submit"
                                variant="success"
                                className="w-100 mt-2"
                                disabled={
                                  verifyLoading ||
                                  token.length !== 6
                                }
                              >
                                <i className="bi bi-check-circle-fill me-1"></i>
                                {verifyLoading
                                  ? "Verifying..."
                                  : "Verify & Enable 2FA"}
                              </Button>
                            </Form>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="alert alert-success mb-0">
                        <i className="bi bi-check-circle-fill me-1"></i>
                        Two-Factor Authentication is enabled.
                      </div>
                    )}
                  </Accordion.Body>
                </Accordion.Item>
              </Accordion>
            </Card.Body>
          </Card>
        </Col>

        {/* RIGHT SIDE */}
        <Col md={7}>
          <Card>
            <Card.Body>
              {/* SEARCH */}
              <div
                className="text-center mb-2"
                style={{
                  backgroundColor: "#edf2f2",
                  padding: "4px",
                }}
              >
                <h3 className="mb-0">
                  <i className="bi bi-search me-2"></i>
                  Search Users
                </h3>
              </div>

              <Form onSubmit={searchUsers}>
                <Row>
                  <Col>
                    <Form.Control
                      type="text"
                      placeholder="Search by username"
                      value={search}
                      onChange={(e) =>
                        setSearch(e.target.value)
                      }
                    />
                  </Col>

                  <Col xs="auto">
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={searchLoading}
                    >
                      <i className="bi bi-search me-1"></i>
                      {searchLoading
                        ? "Searching..."
                        : "Search"}
                    </Button>
                  </Col>
                </Row>
              </Form>

              {/* SEARCH RESULTS */}
              <div className="mt-3">
                {searchResults.map((person) => (
                  <div
                    key={person._id}
                    className="border-bottom p-2 d-flex justify-content-between align-items-center"
                  >
                    <div className="d-flex align-items-center">
                      <Image
                        src={getImageUrl(
                          person.profilePicture
                        )}
                        roundedCircle
                        style={{
                          width: "40px",
                          height: "40px",
                          objectFit: "cover",
                          marginRight: "10px",
                        }}
                        onError={(e) => {
                          e.target.src =
                            "https://via.placeholder.com/40";
                        }}
                      />

                      <span>{person.username}</span>
                    </div>

                    <div>
                      <Button
                        variant="success"
                        size="sm"
                        className="me-1"
                        onClick={() =>
                          followUser(person._id)
                        }
                      >
                        <i className="bi bi-person-plus-fill me-1"></i>
                        Follow
                      </Button>

                      <Button
                        variant="light"
                        size="sm"
                        onClick={() =>
                          chatHandler(person._id)
                        }
                      >
                        <i className="bi bi-chat-dots-fill me-1"></i>
                        Chat
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {!searchLoading &&
                searched &&
                searchResults.length === 0 &&
                !error && (
                  <p className="text-muted text-center mt-3">
                    <i className="bi bi-person-x me-1"></i>
                    No users found
                  </p>
                )}

              {/* FOLLOWERS / FOLLOWING */}
              <Row className="mt-3">
                {/* FOLLOWERS */}
                <Col md={6}>
                  <div
                    className="text-center"
                    style={{
                      backgroundColor: "#edf2f2",
                      padding: "7px",
                    }}
                  >
                    <strong>
                      <i className="bi bi-people-fill me-1"></i>
                      Followers{" "}
                      <span className="badge bg-dark">
                        {followers.length}
                      </span>
                    </strong>
                  </div>

                  {followers.map((person, index) => (
                    <div
                      key={person._id || index}
                      className="border rounded p-2 mt-1"
                    >
                      <span>
                        {person.username ||
                          person._id ||
                          "User"}
                      </span>
                    </div>
                  ))}

                  {followers.length === 0 && (
                    <p className="text-muted text-center mt-2">
                      <i className="bi bi-person-x me-1"></i>
                      No followers
                    </p>
                  )}
                </Col>

                {/* FOLLOWING */}
                <Col md={6}>
                  <div
                    className="text-center"
                    style={{
                      backgroundColor: "#edf2f2",
                      padding: "7px",
                    }}
                  >
                    <strong>
                      <i className="bi bi-person-check-fill me-1"></i>
                      Following{" "}
                      <span className="badge bg-dark">
                        {following.length}
                      </span>
                    </strong>
                  </div>

                  {following.map((person, index) => (
                    <div
                      key={person._id || index}
                      className="border rounded p-2 mt-1 d-flex justify-content-between align-items-center"
                    >
                      <span>
                        {person.username ||
                          person._id ||
                          "User"}
                      </span>

                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() =>
                          unfollowUser(person._id)
                        }
                      >
                        <i className="bi bi-person-dash-fill me-1"></i>
                        Unfollow
                      </Button>
                    </div>
                  ))}

                  {following.length === 0 && (
                    <p className="text-muted text-center mt-2">
                      <i className="bi bi-person-x me-1"></i>
                      No following users
                    </p>
                  )}
                </Col>
              </Row>

              {/* YOUR POSTS */}
              <hr className="mt-4" />

              <h3 className="text-center mb-3">
                <i className="bi bi-file-post-fill me-2"></i>
                Your Posts
              </h3>

              {postsLoading && <Loader />}

              {!postsLoading && myPosts.length === 0 && (
                <div className="text-center text-muted mt-3">
                  <p>
                    <i className="bi bi-inbox me-1"></i>
                    You have not created any posts yet.
                  </p>
                </div>
              )}

              {!postsLoading && myPosts.length > 0 && (
                <PostList
                  posts={myPosts}
                  fetchPosts={fetchMyPosts}
                />
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* MESSAGES */}
      {message && (
        <div className="alert alert-success mt-3">
          <i className="bi bi-check-circle-fill me-1"></i>
          {message}
        </div>
      )}

      {error && (
        <div className="alert alert-danger mt-3">
          <i className="bi bi-exclamation-circle-fill me-1"></i>
          {error}
        </div>
      )}

      {/* LOGOUT */}
      <Row className="justify-content-center">
        <Col md={5}>
          <Button
            onClick={logoutHandler}
            variant="danger"
            className="w-100 mt-3 mb-4"
          >
            <i className="bi bi-box-arrow-right me-1"></i>
            Logout
          </Button>
        </Col>
      </Row>
    </Container>
  );
}

export default Profile;
