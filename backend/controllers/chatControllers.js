const asyncHandler = require("express-async-handler");
const Chat = require("../models/Chat");
const User = require("../models/User");

// ===============================
// CREATE OR GET CHAT
// POST /api/chat
// ===============================
const accessChat = asyncHandler(async (req, res) => {
    const { userId } = req.body;

    if (!userId) {
        res.status(400);
        throw new Error("UserId is required");
    }

    if (userId.toString() === req.user._id.toString()) {
        res.status(400);
        throw new Error("You cannot chat with yourself");
    }

    let chat = await Chat.findOne({
        users: {
            $all: [req.user._id, userId],
        },
    })
        .populate("users", "-password")
        .populate("messages.sender", "-password");

    if (!chat) {
        chat = new Chat({
            users: [req.user._id, userId],
            messages: [],
        });

        await chat.save();

        chat = await Chat.findById(chat._id)
            .populate("users", "-password")
            .populate("messages.sender", "-password");
    }

    res.status(200).json(chat);
});

// ===============================
// SEND MESSAGE
// POST /api/chat/:chatId/message
// ===============================
const sendMessage = asyncHandler(async (req, res) => {
    const { chatId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
        res.status(400);
        throw new Error("Message content is required");
    }

    const chat = await Chat.findById(chatId);

    if (!chat) {
        res.status(404);
        throw new Error("Chat not found");
    }

    const message = {
        sender: req.user._id,
        content: content.trim(),
        timestamp: Date.now(),
    };

    chat.messages.push(message);

    await chat.save();

    const updatedChat = await Chat.findById(chatId)
        .populate("users", "-password")
        .populate("messages.sender", "-password");

    res.status(200).json(updatedChat);
});

// ===============================
// GET USER CHATS
// GET /api/chat
// ===============================
const getUserChats = asyncHandler(async (req, res) => {
    const chats = await Chat.find({
        users: req.user._id,
    })
        .populate("users", "-password")
        .populate("messages.sender", "-password")
        .sort({ updatedAt: -1 });

    res.status(200).json(chats);
});

// ===============================
// GET CHAT MESSAGES
// GET /api/chat/:chatId
// ===============================
const getChatMessages = asyncHandler(async (req, res) => {
    const { chatId } = req.params;

    const chat = await Chat.findById(chatId)
        .populate("users", "-password")
        .populate("messages.sender", "-password");

    if (!chat) {
        res.status(404);
        throw new Error("Chat not found");
    }

    res.status(200).json(chat.messages);
});

module.exports = {
    accessChat,
    sendMessage,
    getUserChats,
    getChatMessages,
};