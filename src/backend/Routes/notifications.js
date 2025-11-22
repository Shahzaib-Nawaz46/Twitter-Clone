import express from "express";
const router = express.Router();
import Notification from "./Models/notificationSchema.js";
import { verifytoken } from "./verify-toekn.js";

// Get all notifications for current user
router.get("/", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;

        const notifications = await Notification.find({ user: userId })
            .populate('from', 'name username img')
            .populate('post')
            .sort({ createdAt: -1 })
            .limit(50);

        const formattedNotifications = notifications.map(notif => ({
            _id: notif._id,
            type: notif.type,
            from: {
                name: notif.from.name,
                username: notif.from.username,
                img: notif.from.img || "https://i.pravatar.cc/48"
            },
            post: notif.post ? {
                _id: notif.post._id,
                content: notif.post.content?.substring(0, 100)
            } : null,
            comment: notif.comment,
            read: notif.read,
            createdAt: notif.createdAt
        }));

        res.json({ notifications: formattedNotifications });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to load notifications" });
    }
});

// Mark notification as read
router.post("/:notificationId/read", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { notificationId } = req.params;

        const notification = await Notification.findOne({
            _id: notificationId,
            user: userId
        });

        if (!notification) {
            return res.status(404).json({ message: "Notification not found" });
        }

        notification.read = true;
        await notification.save();

        res.json({ message: "Notification marked as read" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to mark notification as read" });
    }
});

// Mark all notifications as read
router.post("/read-all", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;

        await Notification.updateMany(
            { user: userId, read: false },
            { $set: { read: true } }
        );

        res.json({ message: "All notifications marked as read" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to mark notifications as read" });
    }
});

// Get unread count
router.get("/unread-count", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;

        const count = await Notification.countDocuments({
            user: userId,
            read: false
        });

        res.json({ count });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to get unread count" });
    }
});

export default router;



