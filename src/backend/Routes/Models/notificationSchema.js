import mongoose from "mongoose";

const NotificationSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // user who receives notification
    from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // user who triggered notification
    type: { 
        type: String, 
        enum: ['like', 'comment', 'retweet', 'follow', 'mention', 'message'],
        required: true 
    },
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post" }, // post related to notification (if applicable)
    comment: { type: String }, // comment text (for comment notifications)
    read: { type: Boolean, default: false }
}, { timestamps: true });

const Notification = mongoose.model('Notification', NotificationSchema, "notifications");

export default Notification;

