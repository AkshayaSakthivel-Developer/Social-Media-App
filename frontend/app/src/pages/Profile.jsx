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

function Profile() {
  const navigate = useNavigate();

  // ==============================
  // USER
  // ==============================

  const [user, setUser] = useState({});

  // ==============================
  // 2FA
  // ==============================

  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [token, setToken] = useState("");

  const [loading, setLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);

  // ==============================
  // PROFILE PICTURE
  // ==============================

  const [selectedFile, setSelectedFile] = useState(null);

  // ==============================
  // MESSAGE
  // ==============================

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // ==============================
  // SEARCH
  // ==============================

  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  // ==============================
  // YOUR POSTS
  // ==============================

  const [myPosts, setMyPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(false);

  // ==============================
  // GET USER
  // ==============================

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

  // ==============================
  // GET MY POSTS
  // ==============================

  const fetchMyPosts = async () => {
    try {
      setPostsLoading(true);
      setError("");

      if (!user.token) {
        setPostsLoading(false);
        return;
      }

      const config = {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.get(
        "http://localhost:5000/api/posts",
        config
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

  // ==============================
  // FETCH POSTS
  // ==============================

  useEffect(() => {
    if (user.token) {
      fetchMyPosts();
    }
  }, [user.token]);

  // ==============================
  // ENABLE 2FA
  // ==============================

  const enable2FA = async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      setQrCode("");
      setSecret("");
      setToken("");

      if (!user.token) {
        setError(
          "Login token not found. Please login again."
        );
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
        "http://localhost:5000/api/auth/enable-2fa",
        {},
        config
      );

      setSecret(data.secret);

      if (data.otpauth_url) {
        const qrImage = await QRCode.toDataURL(
          data.otpauth_url
        );

        setQrCode(qrImage);
      }

      setMessage(
        "Scan the QR code using Google Authenticator."
      );

      const updatedUser = {
        ...user,
        twoFactorAuthSecret: data.secret,
      };

      setUser(updatedUser);

      localStorage.setItem(
        "userInfo",
        JSON.stringify(updatedUser)
      );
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

  // ==============================
  // OTP
  // ==============================

  const handleTokenChange = (e) => {
    const value = e.target.value
      .replace(/\D/g, "")
      .slice(0, 6);

    setToken(value);
    setError("");
  };

  // ==============================
  // VERIFY 2FA
  // ==============================

  const verify2FA = async (e) => {
    e.preventDefault();

    if (token.length !== 6) {
      setError(
        "Please enter a valid 6-digit OTP."
      );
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
        "http://localhost:5000/api/auth/verify-2fa",
        {
          token: token,
        },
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
      setSecret("");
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

  // ==============================
  // FILE SELECT
  // ==============================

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

  // ==============================
  // UPLOAD PROFILE PICTURE
  // ==============================

  const uploadProfilePicture = async () => {
    if (!selectedFile) {
      setError(
        "Please select a profile picture."
      );
      return;
    }

    if (!user.token) {
      setError(
        "Login token not found. Please login again."
      );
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
        "http://localhost:5000/api/users/profile/upload",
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
      console.error(
        "Profile Picture Upload Error:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Profile picture upload failed."
      );
    }
  };

  // ==============================
  // SEARCH USERS
  // ==============================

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
      setError(
        "Login token not found. Please login again."
      );
      navigate("/login");
      return;
    }

    try {
      setSearchLoading(true);
      setSearched(true);
      setError("");
      setMessage("");
      setSearchResults([]);

      const config = {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      };

      const response = await axios.get(
        `http://localhost:5000/api/users/search?keyword=${encodeURIComponent(
          keyword
        )}`,
        config
      );

      if (Array.isArray(response.data)) {
        setSearchResults(response.data);
      } else {
        setSearchResults([]);
      }
    } catch (err) {
      console.error(
        "Search Users Error:",
        err
      );

      setSearchResults([]);

      setError(
        err.response?.data?.message ||
          "Unable to search users."
      );
    } finally {
      setSearchLoading(false);
    }
  };

  // ==============================
  // FOLLOW USER
  // ==============================

  const followUser = async (userId) => {
    try {
      setError("");
      setMessage("");

      const config = {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.post(
        `http://localhost:5000/api/users/follow/${userId}`,
        {},
        config
      );

      setMessage(
        data.message ||
          "User followed successfully!"
      );

      const { data: profileData } =
        await axios.get(
          "http://localhost:5000/api/users/profile",
          config
        );

      const updatedUser = {
        ...user,
        ...profileData,
      };

      setUser(updatedUser);

      localStorage.setItem(
        "userInfo",
        JSON.stringify(updatedUser)
      );
    } catch (err) {
      console.error(
        "Follow User Error:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to follow user."
      );
    }
  };

  // ==============================
  // UNFOLLOW USER
  // ==============================

  const unfollowUser = async (userId) => {
    try {
      setError("");
      setMessage("");

      if (!user.token) {
        setError(
          "Login token not found. Please login again."
        );
        navigate("/login");
        return;
      }

      const config = {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.post(
        `http://localhost:5000/api/users/unfollow/${userId}`,
        {},
        config
      );

      setMessage(
        data.message ||
          "User unfollowed successfully!"
      );

      const { data: profileData } =
        await axios.get(
          "http://localhost:5000/api/users/profile",
          config
        );

      const updatedUser = {
        ...user,
        ...profileData,
      };

      setUser(updatedUser);

      localStorage.setItem(
        "userInfo",
        JSON.stringify(updatedUser)
      );
    } catch (err) {
      console.error(
        "Unfollow User Error:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to unfollow user."
      );
    }
  };

  // ==============================
  // CHAT
  // ==============================

  const chatHandler = async (userId) => {
    try {
      setLoading(true);
      setError("");

      if (!user.token) {
        setError(
          "Login token not found. Please login again."
        );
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
        "http://localhost:5000/api/chat",
        {
          userId,
        },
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

  // ==============================
  // LOGOUT
  // ==============================

  const logoutHandler = () => {
    localStorage.removeItem("userInfo");
    navigate("/login");
  };

  // ==============================
  // PROFILE IMAGE
  // ==============================

  const profileImage = user.profilePicture
    ? `http://localhost:5000${user.profilePicture}`
    : "https://via.placeholder.com/100";

  // ==============================
  // FOLLOWERS / FOLLOWING
  // ==============================

  const followers = user.followers || [];
  const following = user.following || [];

  // ==============================
  // RETURN
  // ==============================

  return (
    <Container className="mt-4">

      <Row>

        {/* ==============================
            LEFT PROFILE
        ============================== */}

        <Col md={5} className="mb-4">

          <Card>

            <Card.Body>

              {/* WELCOME */}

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

              {/* FILE */}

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
                style={{
                  backgroundColor: "#edf2f2",
                }}
              >
                <strong>
                  <i className="bi bi-person-fill me-1"></i>
                  Username:
                </strong>

                <span className="float-end">
                  {user.username ||
                    "Not available"}
                </span>
              </div>

              {/* EMAIL */}

              <div
                className="p-2 mb-3"
                style={{
                  backgroundColor: "#edf2f2",
                }}
              >
                <strong>
                  <i className="bi bi-envelope-fill me-1"></i>
                  Email:
                </strong>

                <span className="float-end">
                  {user.email ||
                    "Not available"}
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
                              Scan using Google
                              Authenticator.
                            </p>

                            {secret && (
                              <div className="border rounded p-2">
                                <strong>
                                  Secret:
                                </strong>
                                <br />
                                {secret}
                              </div>
                            )}

                            <Form
                              onSubmit={verify2FA}
                              className="mt-3"
                            >

                              <Form.Control
                                type="text"
                                value={token}
                                onChange={
                                  handleTokenChange
                                }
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
                        Two-Factor Authentication
                        is enabled.
                      </div>

                    )}

                  </Accordion.Body>

                </Accordion.Item>

              </Accordion>

            </Card.Body>

          </Card>

        </Col>

        {/* ==============================
            RIGHT SIDE
        ============================== */}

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
                        src={
                          person.profilePicture
                            ? `http://localhost:5000${person.profilePicture}`
                            : "https://via.placeholder.com/40"
                        }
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

                      <span>
                        {person.username}
                      </span>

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

              {/* ==============================
                  FOLLOWERS / FOLLOWING
              ============================== */}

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

                  {followers.map(
                    (person, index) => (

                      <div
                        key={
                          person._id || index
                        }
                        className="border rounded p-2 mt-1"
                      >

                        <span>
                          {person.username ||
                            person._id ||
                            "User"}
                        </span>

                      </div>

                    )
                  )}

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

                  {following.map(
                    (person, index) => (

                      <div
                        key={
                          person._id || index
                        }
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
                            unfollowUser(
                              person._id
                            )
                          }
                        >
                          <i className="bi bi-person-dash-fill me-1"></i>
                          Unfollow
                        </Button>

                      </div>

                    )
                  )}

                  {following.length === 0 && (
                    <p className="text-muted text-center mt-2">
                      <i className="bi bi-person-x me-1"></i>
                      No following users
                    </p>
                  )}

                </Col>

              </Row>

              {/* ==============================
                  YOUR POSTS
              ============================== */}

              <hr className="mt-4" />

              <h3 className="text-center mb-3">
                <i className="bi bi-file-post-fill me-2"></i>
                Your Posts
              </h3>

              {postsLoading && <Loader />}

              {!postsLoading &&
                myPosts.length === 0 && (
                  <div className="text-center text-muted mt-3">
                    <p>
                      <i className="bi bi-inbox me-1"></i>
                      You have not created any
                      posts yet.
                    </p>
                  </div>
                )}

              {!postsLoading &&
                myPosts.length > 0 && (
                  <PostList
                    posts={myPosts}
                    fetchPosts={fetchMyPosts}
                  />
                )}

            </Card.Body>

          </Card>

        </Col>

      </Row>

      {/* ==============================
          MESSAGES
      ============================== */}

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

      {/* ==============================
          LOGOUT
      ============================== */}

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