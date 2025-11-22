import mongoose from "mongoose";

const MessageSchema = new mongoose.Schema({
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true },
    image: { type: String },
    read: { type: Boolean, default: false }
}, { timestamps: true });

const ConversationSchema = new mongoose.Schema({
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
    lastMessageAt: { type: Date }
}, { timestamps: true });

const Message = mongoose.model('Message', MessageSchema, "messages");
const Conversation = mongoose.model('Conversation', ConversationSchema, "conversations");

export { Message, Conversation };

