
import React, { useEffect, useState } from "react";
import { Row, Col, Button } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import PostForm from "../components/Posts/PostForm";
import PostList from "../components/Posts/PostList";
import Loader from "../components/Loader";
import Message from "../components/Message";
import API_BASE_URL from "../config/api";

function Home() {
    const navigate = useNavigate();

    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const userInfo = JSON.parse(
        localStorage.getItem("userInfo") || "{}"
    );

    const fetchPosts = async () => {
        try {
            setLoading(true);
            setError("");

            const config = {
                headers: {
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            const { data } = await axios.get(
                `${API_BASE_URL}/api/posts`,
                config
            );

            setPosts(data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPosts();
    }, []);

    return (
        <>
            <Row className="mt-4">
                <Col md={8} className="mx-auto">

                    <div className="d-flex justify-content-between align-items-center mb-3">

                        <h2>Home</h2>

                        {userInfo.token && (
                            <Button
                                variant="outline-primary"
                                onClick={() => navigate("/profile")}
                            >
                                My Profile
                            </Button>
                        )}

                    </div>

                    {userInfo.token ? (
                        <PostForm fetchPosts={fetchPosts} />
                    ) : (
                        <Message variant="info">
                            Please login to create a post.
                        </Message>
                    )}

                    {loading && <Loader />}

                    {error && (
                        <Message variant="danger">
                            {error}
                        </Message>
                    )}

                    {!loading && !error && (
                        <PostList
                            posts={posts}
                            fetchPosts={fetchPosts}
                        />
                    )}

                </Col>
            </Row>
        </>
    );
}

export default Home;
