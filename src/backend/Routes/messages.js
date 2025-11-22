import express from "express";
const router = express.Router();
import { Message, Conversation } from "./Models/messageSchema.js";
import Data from "./Models/schama.js";
import Notification from "./Models/notificationSchema.js";
import { verifytoken } from "./verify-toekn.js";

// Get all conversations for current user
router.get("/conversations", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;

        const conversations = await Conversation.find({
            participants: userId
        })
        .populate('participants', 'name username img')
        .populate('lastMessage')
        .sort({ lastMessageAt: -1 });

        // Format conversations with unread status
        const formattedConversations = await Promise.all(conversations.map(async (conv) => {
            const otherParticipant = conv.participants.find(p => String(p._id) !== String(userId));
            
            // Check if last message is unread (only if it's from the other user)
            let lastMessageUnread = false;
            if (conv.lastMessage) {
                const lastMsg = await Message.findById(conv.lastMessage);
                if (lastMsg && String(lastMsg.sender) !== String(userId)) {
                    lastMessageUnread = !lastMsg.read;
                }
            }
            
            return {
                _id: conv._id,
                otherUser: {
                    _id: otherParticipant._id,
                    name: otherParticipant.name,
                    username: otherParticipant.username,
                    img: otherParticipant.img || "https://i.pravatar.cc/48"
                },
                lastMessage: conv.lastMessage ? {
                    content: conv.lastMessage.content,
                    createdAt: conv.lastMessage.createdAt,
                    read: !lastMessageUnread
                } : null,
                lastMessageAt: conv.lastMessageAt || conv.createdAt,
                createdAt: conv.createdAt
            };
        }));

        res.json({ conversations: formattedConversations });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to load conversations" });
    }
});

// Get or create conversation with a user
router.get("/conversation/:username", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;
        let { username } = req.params;

        if (!username.startsWith("@")) {
            username = `@${username}`;
        }

        const otherUser = await Data.findOne({ username });
        if (!otherUser) {
            return res.status(404).json({ message: "User not found" });
        }

        let conversation = await Conversation.findOne({
            participants: { $all: [userId, otherUser._id] }
        }).populate('participants', 'name username img');

        if (!conversation) {
            conversation = new Conversation({
                participants: [userId, otherUser._id]
            });
            await conversation.save();
            await conversation.populate('participants', 'name username img');
        }

        const otherParticipant = conversation.participants.find(p => String(p._id) === String(otherUser._id));

        res.json({
            conversation: {
                _id: conversation._id,
                otherUser: {
                    _id: otherParticipant._id,
                    name: otherParticipant.name,
                    username: otherParticipant.username,
                    img: otherParticipant.img || "https://i.pravatar.cc/48"
                }
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to get conversation" });
    }
});

// Get messages in a conversation
router.get("/conversation/:conversationId/messages", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.participants.includes(userId)) {
            return res.status(404).json({ message: "Conversation not found" });
        }

        const messages = await Message.find({ conversation: conversationId })
            .populate('sender', 'name username img')
            .sort({ createdAt: 1 });

        const formattedMessages = messages.map(msg => ({
            _id: msg._id,
            sender: {
                _id: msg.sender._id,
                name: msg.sender.name,
                username: msg.sender.username,
                img: msg.sender.img || "https://i.pravatar.cc/48"
            },
            content: msg.content,
            image: msg.image,
            read: msg.read,
            createdAt: msg.createdAt,
            isMine: String(msg.sender._id) === String(userId)
        }));

        res.json({ messages: formattedMessages });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to load messages" });
    }
});

// Send a message
router.post("/conversation/:conversationId/messages", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;
        const { content, image } = req.body;

        if (!content || content.trim() === "") {
            return res.status(400).json({ message: "Message content is required" });
        }

        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.participants.includes(userId)) {
            return res.status(404).json({ message: "Conversation not found" });
        }

        const message = new Message({
            conversation: conversationId,
            sender: userId,
            content: content.trim(),
            image: image || null
        });

        await message.save();

        // Update conversation last message
        conversation.lastMessage = message._id;
        conversation.lastMessageAt = new Date();
        await conversation.save();

        // Create notification for the recipient (don't notify if messaging yourself)
        const otherParticipant = conversation.participants.find(p => String(p) !== String(userId));
        if (otherParticipant && String(otherParticipant) !== String(userId)) {
            await Notification.create({
                user: otherParticipant,
                from: userId,
                type: 'message',
                comment: content.trim().substring(0, 50) // Store message preview
            });
        }

        const populatedMessage = await Message.findById(message._id)
            .populate('sender', 'name username img');

        res.status(201).json({
            message: {
                _id: populatedMessage._id,
                sender: {
                    _id: populatedMessage.sender._id,
                    name: populatedMessage.sender.name,
                    username: populatedMessage.sender.username,
                    img: populatedMessage.sender.img || "https://i.pravatar.cc/48"
                },
                content: populatedMessage.content,
                image: populatedMessage.image,
                read: populatedMessage.read,
                createdAt: populatedMessage.createdAt,
                isMine: true
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to send message" });
    }
});

// Mark messages as read
router.post("/conversation/:conversationId/read", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.participants.includes(userId)) {
            return res.status(404).json({ message: "Conversation not found" });
        }

        await Message.updateMany(
            { conversation: conversationId, sender: { $ne: userId }, read: false },
            { $set: { read: true } }
        );

        res.json({ message: "Messages marked as read" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to mark messages as read" });
    }
});

// Get unread messages count for all conversations
router.get("/unread-count", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;

        const conversations = await Conversation.find({
            participants: userId
        });

        let totalUnread = 0;

        for (const conv of conversations) {
            const unreadCount = await Message.countDocuments({
                conversation: conv._id,
                sender: { $ne: userId },
                read: false
            });
            totalUnread += unreadCount;
        }

        res.json({ count: totalUnread });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to get unread count" });
    }
});

export default router;

