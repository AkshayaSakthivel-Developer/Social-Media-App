import React, { useEffect, useState } from "react";
import { ListGroup, Button, Image } from "react-bootstrap";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import Loader from "../Loader";
import Message from "../Message";

function ChatList() {
  const navigate = useNavigate();

  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ==============================
  // GET USER INFO
  // ==============================

  const userInfo = JSON.parse(
    localStorage.getItem("userInfo") || "null"
  );

  // ==============================
  // FETCH CHATS
  // ==============================

  const fetchChats = async () => {
    if (!userInfo || !userInfo.token) {
      navigate("/login");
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
        "http://localhost:5000/api/chat",
        config
      );

      setChats(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Fetch Chats Error:", err);
      console.error("Server response:", err.response?.data);

      if (err.response?.status === 401) {
        setError("Session expired. Please login again.");
      } else if (err.response?.status === 404) {
        setError(
          "Chat API not found. Please check the backend chat route."
        );
      } else {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load chats."
        );
      }

      setChats([]);
    } finally {
      setLoading(false);
    }
  };

  // ==============================
  // LOAD CHATS
  // ==============================

  useEffect(() => {
    fetchChats();
  }, []);

  // ==============================
  // OPEN CHAT
  // ==============================

  const openChat = (chatId) => {
    navigate(`/chat/${chatId}`);
  };

  // ==============================
  // PROFILE IMAGE
  // ==============================

  const getProfileImage = (person) => {
    if (person?.profilePicture) {
      return `http://localhost:5000${person.profilePicture}`;
    }

    return "https://via.placeholder.com/40";
  };

  // ==============================
  // RENDER
  // ==============================

  return (
    <div className="p-3">

      <div className="d-flex justify-content-between align-items-center mb-3">

        <h4 className="mb-0">
          My Chats
        </h4>

        <Button
          variant="primary"
          size="sm"
          onClick={() => navigate("/")}
        >
          Home
        </Button>

      </div>

      {/* LOADING */}

      {loading && <Loader />}

      {/* ERROR */}

      {error && (
        <Message variant="danger">
          {error}
        </Message>
      )}

      {/* CHAT LIST */}

      {!loading && !error && (
        <>
          {chats.length > 0 ? (

            <ListGroup>

              {chats.map((chat) => {

                const otherUser =
                  chat.users?.find(
                    (person) =>
                      person._id !== userInfo?._id
                  );

                return (
                  <ListGroup.Item
                    key={chat._id}
                    action
                    onClick={() =>
                      openChat(chat._id)
                    }
                    className="d-flex justify-content-between align-items-center"
                  >

                    <div className="d-flex align-items-center">

                      <Image
                        src={getProfileImage(otherUser)}
                        alt={
                          otherUser?.username ||
                          "User"
                        }
                        roundedCircle
                        style={{
                          width: "45px",
                          height: "45px",
                          objectFit: "cover",
                        }}
                        onError={(e) => {
                          e.target.src =
                            "https://via.placeholder.com/40";
                        }}
                      />

                      <div className="ms-2">

                        <strong>
                          {chat.isGroupChat
                            ? chat.chatName
                            : otherUser?.username ||
                              "User"}
                        </strong>

                        {chat.latestMessage && (
                          <div>
                            <small className="text-muted">

                              {chat.latestMessage
                                .sender?.username
                                ? `${chat.latestMessage.sender.username}: `
                                : ""}

                              {chat.latestMessage.content
                                ? chat.latestMessage.content.substring(
                                    0,
                                    30
                                  )
                                : ""}

                            </small>
                          </div>
                        )}

                        {!chat.latestMessage && (
                          <div>
                            <small className="text-muted">
                              No messages yet
                            </small>
                          </div>
                        )}

                      </div>

                    </div>

                  </ListGroup.Item>
                );
              })}

            </ListGroup>

          ) : (

            <div className="text-center mt-4">

              <p className="text-muted">
                No chats found. Start chatting!
              </p>

              <Button
                variant="primary"
                onClick={() => navigate("/")}
              >
                Find Users
              </Button>

            </div>

          )}
        </>
      )}

    </div>
  );
}

export default ChatList;