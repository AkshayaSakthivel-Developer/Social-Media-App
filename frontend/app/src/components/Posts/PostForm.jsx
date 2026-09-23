import React, { useState } from "react";
import { Form, Button } from "react-bootstrap";
import axios from "axios";

import Loader from "../Loader";
import Message from "../Message";

import "bootstrap-icons/font/bootstrap-icons.css";

function PostForm({ fetchPosts }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState("");
    const [content, setContent] = useState("");
    const [image, setImage] = useState(null);

    const handleClose = () => {
        setMessage("");
    };

    const submitHandler = async (e) => {
        e.preventDefault();

        if (!content.trim() && !image) {
            setError("Please enter something or select an image.");
            return;
        }

        const formData = new FormData();

        formData.append("content", content);

        if (image) {
            formData.append("image", image);
        }

        try {
            setLoading(true);
            setError(null);
            setMessage("");

            const userInfo = JSON.parse(
                localStorage.getItem("userInfo") || "{}"
            );

            if (!userInfo.token) {
                setError("Please login to create a post.");
                setLoading(false);
                return;
            }

            const config = {
                headers: {
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            await axios.post(
                "http://localhost:5000/api/posts",
                formData,
                config
            );

            // Clear content
            setContent("");

            // Clear selected image
            setImage(null);

            // Reset file input
            const fileInput = document.getElementById("postImage");

            if (fileInput) {
                fileInput.value = "";
            }

            setMessage("Post created successfully!");

            // Refresh posts
            if (fetchPosts) {
                fetchPosts();
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to create post."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {/* LOADER */}

            {loading && <Loader />}

            {/* ERROR MESSAGE */}

            {error && (
                <Message
                    variant="danger"
                    onClose={() => setError(null)}
                >
                    <i className="bi bi-exclamation-circle-fill me-2"></i>
                    {error}
                </Message>
            )}

            {/* SUCCESS MESSAGE */}

            {message && (
                <Message
                    variant="success"
                    onClose={handleClose}
                >
                    <i className="bi bi-check-circle-fill me-2"></i>
                    {message}
                </Message>
            )}

            {/* POST FORM */}

            <Form onSubmit={submitHandler}>

                {/* ============================= */}
                {/* CONTENT */}
                {/* ============================= */}

                <Form.Group
                    controlId="content"
                    className="mb-3"
                >
                    <Form.Control
                        as="textarea"
                        rows={2}
                        placeholder="What's on your mind?"
                        value={content}
                        onChange={(e) =>
                            setContent(e.target.value)
                        }
                    />
                </Form.Group>

                {/* ============================= */}
                {/* IMAGE */}
                {/* ============================= */}

                <Form.Group
                    className="mb-2"
                >
                    <Form.Control
                        id="postImage"
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                            setImage(e.target.files[0])
                        }
                    />
                </Form.Group>

                {/* ============================= */}
                {/* POST BUTTON */}
                {/* ============================= */}

                <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={loading}
                >
                    <i className="bi bi-send-fill me-1"></i>

                    {loading
                        ? "Posting..."
                        : "Post"}
                </Button>

            </Form>
        </>
    );
}

export default PostForm;