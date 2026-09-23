import React, { useState, useEffect, useRef } from "react";
import { Container, Form, Button, Card } from "react-bootstrap";
import { useParams } from "react-router-dom";
import io from "socket.io-client";
import axios from "axios";

import Loader from "../Loader";
import Message from "../Message";

const ENDPOINT = "http://localhost:5000";

let socket;

function Chat() {
    const { chatId } = useParams();
    <Button
    type="submit"
    variant="primary"
    disabled={!chatId}
>
    Send
</Button>

    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [messageContent, setMessageContent] = useState("");

    const userInfo = JSON.parse(
        localStorage.getItem("userInfo") || "null"
    );

    const scrollRef = useRef();

    const handleClose = () => {
        setError(null);
    };

    // Fetch messages
    const fetchMessages = async () => {
        try {
            setLoading(true);
            setError(null);

            if (!chatId) {
                setError("Chat ID is missing.");
                setLoading(false);
                return;
            }

            if (!userInfo?.token) {
                setError("Please login first.");
                setLoading(false);
                return;
            }

            const config = {
                headers: {
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            const { data } = await axios.get(
                `http://localhost:5000/api/chat/${chatId}`,
                config
            );

            setMessages(data);
            setLoading(false);

            // Join this chat room
            if (socket) {
                socket.emit("joinChat", chatId);
            }
        } catch (err) {
            setLoading(false);

            setError(
                err.response?.data?.message ||
                err.message
            );
        }
    };

    // Connect socket and fetch messages
    useEffect(() => {
        if (!chatId || !userInfo?.token) {
            return;
        }

        socket = io(ENDPOINT);

        fetchMessages();

        return () => {
            if (socket) {
                socket.disconnect();
            }
        };
    }, [chatId]);

    // Receive new messages
    useEffect(() => {
        if (!socket) {
            return;
        }

        const messageReceived = (newMessage) => {
            if (
                newMessage.chatId === chatId ||
                newMessage.chat?._id === chatId
            ) {
                setMessages((prevMessages) => [
                    ...prevMessages,
                    newMessage,
                ]);
            }
        };

        socket.on(
            "receiveMessage",
            messageReceived
        );

        return () => {
            socket.off(
                "receiveMessage",
                messageReceived
            );
        };
    }, [chatId]);

    // Auto scroll
    useEffect(() => {
        scrollRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [messages]);

    // Send message
    const submitHandler = async (e) => {
        e.preventDefault();

        if (!messageContent.trim()) {
            return;
        }

        if (!chatId) {
            setError("Chat ID is missing.");
            return;
        }

        try {
            const config = {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            const { data } = await axios.post(
                `http://localhost:5000/api/chat/${chatId}/message`,
                {
                    content: messageContent.trim(),
                },
                config
            );

            const newMessage = data.messages
                ? data.messages[data.messages.length - 1]
                : data;

            setMessages((prevMessages) => [
                ...prevMessages,
                newMessage,
            ]);

            socket.emit("sendMessage", {
                chatId: chatId,
                ...newMessage,
            });

            setMessageContent("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message
            );
        }
    };

    return (
        <Container className="mt-3">
            <h4>Chat</h4>

            {loading && <Loader />}

            {error && (
                <Message
                    variant="danger"
                    onClose={handleClose}
                >
                    {error}
                </Message>
            )}

            <Card
                style={{
                    height: "70vh",
                    overflowY: "auto",
                }}
                className="p-3 mb-3"
            >
                {messages.length > 0 ? (
                    messages.map((m) => {
                        const senderId =
                            m.sender?._id ||
                            m.sender;

                        const isMyMessage =
                            senderId === userInfo?._id;

                        return (
                            <div
                                key={m._id}
                                className={`mb-2 p-2 rounded ${
                                    isMyMessage
                                        ? "bg-primary text-white ms-auto"
                                        : "bg-light"
                                }`}
                                style={{
                                    maxWidth: "60%",
                                    width: "fit-content",
                                    marginLeft: isMyMessage
                                        ? "auto"
                                        : "0",
                                }}
                            >
                                <small>
                                    {m.sender?.username || "User"}:
                                </small>{" "}
                                {m.content}
                            </div>
                        );
                    })
                ) : (
                    !loading && (
                        <p className="text-muted">
                            No messages yet. Start chatting!
                        </p>
                    )
                )}

                <div ref={scrollRef}></div>
            </Card>

            <Form
                onSubmit={submitHandler}
                className="d-flex gap-2"
            >
                <Form.Control
                    type="text"
                    placeholder="Type a message..."
                    value={messageContent}
                    onChange={(e) =>
                        setMessageContent(e.target.value)
                    }
                />

                <Button
                    type="submit"
                    variant="primary"
                    disabled={!chatId}
                >
                    Send
                </Button>
            </Form>
        </Container>
    );
}

export default Chat;