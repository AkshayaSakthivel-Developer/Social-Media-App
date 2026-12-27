
import React, { useState } from "react";
import {
    Container,
    Form,
    Button,
    Card,
    ListGroup,
} from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import Loader from "../components/Loader";
import Message from "../components/Message";
import API_BASE_URL from "../config/api";

function Users() {
    const navigate = useNavigate();

    const [keyword, setKeyword] = useState("");
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const userInfo = JSON.parse(
        localStorage.getItem("userInfo") || "null"
    );

    // ==============================
    // SEARCH USERS
    // ==============================

    const searchHandler = async (e) => {
        e.preventDefault();

        if (!userInfo?.token) {
            navigate("/login");
            return;
        }

        if (!keyword.trim()) {
            setUsers([]);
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

            const { data } = await axios.get(
                `${API_BASE_URL}/api/users/search?keyword=${encodeURIComponent(
                    keyword.trim()
                )}`,
                config
            );

            setUsers(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to search users."
            );

            setUsers([]);
        } finally {
            setLoading(false);
        }
    };

    // ==============================
    // START CHAT
    // ==============================

    const startChat = async (userId) => {
        if (!userInfo?.token) {
            navigate("/login");
            return;
        }

        try {
            setError("");

            const config = {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            const { data } = await axios.post(
                `${API_BASE_URL}/api/chat`,
                {
                    userId: userId,
                },
                config
            );

            navigate(`/chat/${data._id}`);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to start chat."
            );
        }
    };

    return (
        <Container className="mt-4">

            <div className="d-flex justify-content-between align-items-center mb-3">
                <h3>Find Users</h3>

                <Button
                    variant="secondary"
                    onClick={() => navigate("/chats")}
                >
                    My Chats
                </Button>
            </div>

            <Form
                onSubmit={searchHandler}
                className="d-flex gap-2 mb-3"
            >
                <Form.Control
                    type="text"
                    placeholder="Search username..."
                    value={keyword}
                    onChange={(e) =>
                        setKeyword(e.target.value)
                    }
                />

                <Button
                    type="submit"
                    variant="primary"
                    disabled={loading}
                >
                    {loading ? "Searching..." : "Search"}
                </Button>
            </Form>

            {loading && <Loader />}

            {error && (
                <Message variant="danger">
                    {error}
                </Message>
            )}

            {!loading && users.length > 0 && (
                <ListGroup>
                    {users.map((user) => (
                        <ListGroup.Item
                            key={user._id}
                            className="d-flex justify-content-between align-items-center"
                        >
                            <div>
                                <strong>
                                    {user.username}
                                </strong>

                                <div>
                                    <small className="text-muted">
                                        {user.email}
                                    </small>
                                </div>
                            </div>

                            <Button
                                variant="success"
                                onClick={() =>
                                    startChat(user._id)
                                }
                            >
                                Chat
                            </Button>
                        </ListGroup.Item>
                    ))}
                </ListGroup>
            )}

            {!loading &&
                keyword &&
                users.length === 0 &&
                !error && (
                    <Card className="p-3 text-center">
                        <p className="mb-0 text-muted">
                            No users found.
                        </p>
                    </Card>
                )}

        </Container>
    );
}

export default Users;
