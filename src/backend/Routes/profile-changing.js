import express from "express";
import Signup from "./Models/schama.js"; // User model
import Notification from "./Models/notificationSchema.js"
import { verifytoken } from "./verify-toekn.js";
import mongoose from "mongoose";

const router = express.Router();

/* ------------------------------------------
   1 GET USER PROFILE (shows name, username, img, counts, joined date)
------------------------------------------- */
router.get("/me", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;

        const user = await Signup.findById(
            userId,
            "name username img followers following createdAt"
        ); // select only needed fields

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const followersCount = Array.isArray(user.followers) ? user.followers.length : 0;
        const followingCount = Array.isArray(user.following) ? user.following.length : 0;

        res.json({
            name: user.name,
            username: user.username,
            img: user.img,
            followersCount,
            followingCount,
            joinedAt: user.createdAt
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error" });
    }
});

/* ------------------------------------------
   4 SUGGEST OTHER USERS (up to 5)
------------------------------------------- */
router.get("/suggestions", verifytoken, async (req, res) => {
    try {
        const currentUserId = req.user.id;

         const users = await Signup.aggregate([
      { $match: { _id: { $ne: new mongoose.Types.ObjectId(currentUserId) } } },
      { $sample: { size: 5 } },
      { $project: { name: 1, username: 1, img: 1 } }
    ]);
        
        console.log(users)
        res.json(users);
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to load suggestions" });
    }
});

/* ------------------------------------------
   4 GET PUBLIC USER PROFILE BY USERNAME
------------------------------------------- */
router.get("/user/:username", verifytoken, async (req, res) => {
    try {
        const raw = req.params.username;
        const username = raw.startsWith("@") ? raw : `@${raw}`;

        const currentUserId = req.user.id;

        const user = await Signup.findOne(
            { username },
            "name username img followers following"
        );

        if (!user) {
            return res.json({ found: false });
        }

        const followersCount = Array.isArray(user.followers) ? user.followers.length : 0;
        const followingCount = Array.isArray(user.following) ? user.following.length : 0;
        const isFollowing = Array.isArray(user.followers) && user.followers.some(id => String(id) === String(currentUserId));

        res.json({
            found: true,
            name: user.name,
            username: user.username,
            img: user.img,
            followersCount,
            followingCount,
            isFollowing
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to load user" });
    }
});

/* ------------------------------------------
   5 FOLLOW / UNFOLLOW
------------------------------------------- */
router.post("/follow", verifytoken, async (req, res) => {
    try {
        const currentUserId = req.user.id;
        let { targetUsername } = req.body;

        if (!targetUsername) {
            return res.status(400).json({ message: "targetUsername is required" });
        }

        if (!targetUsername.startsWith("@")) {
            targetUsername = `@${targetUsername}`;
        }

        const target = await Signup.findOne({ username: targetUsername });
        if (!target) {
            return res.status(404).json({ message: "Target user not found" });
        }

        if (String(target._id) === String(currentUserId)) {
            return res.status(400).json({ message: "You cannot follow yourself" });
        }

        await Signup.findByIdAndUpdate(
            target._id,
            { $addToSet: { followers: currentUserId } }
        );

        await Signup.findByIdAndUpdate(
            currentUserId,
            { $addToSet: { following: target._id } }
        );

        // Create notification
        await Notification.create({
            user: target._id,
            from: currentUserId,
            type: 'follow'
        });

        res.json({ message: "Followed" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to follow" });
    }
});

router.post("/unfollow", verifytoken, async (req, res) => {
    try {
        const currentUserId = req.user.id;
        let { targetUsername } = req.body;

        if (!targetUsername) {
            return res.status(400).json({ message: "targetUsername is required" });
        }

        if (!targetUsername.startsWith("@")) {
            targetUsername = `@${targetUsername}`;
        }

        const target = await Signup.findOne({ username: targetUsername });
        if (!target) {
            return res.status(404).json({ message: "Target user not found" });
        }

        await Signup.findByIdAndUpdate(
            target._id,
            { $pull: { followers: currentUserId } }
        );

        await Signup.findByIdAndUpdate(
            currentUserId,
            { $pull: { following: target._id } }
        );

        // Remove notification
        await Notification.findOneAndDelete({
            user: target._id,
            from: currentUserId,
            type: 'follow'
        });

        res.json({ message: "Unfollowed" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to unfollow" });
    }
});

/* ------------------------------------------
   2 UPDATE PROFILE (name, username, img URL)
------------------------------------------- */
router.post("/update", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;

        const { name, username, img } = req.body;

        const updated = await Signup.findByIdAndUpdate(
            userId,
            { name, username, img },
            { new: true }
        );

        res.json({
            message: "Profile updated successfully",
            updated
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to update profile" });
    }
});

/* ------------------------------------------
   3 SEARCH USER BY USERNAME (POST request)
------------------------------------------- */
router.post("/search", async (req, res) => {
    try {
        const { searchTerm } = req.body;

        const user = await Signup.findOne(
            {
                $or: [
                    { username: { $regex: searchTerm, $options: "i" } },
                    { name: { $regex: searchTerm, $options: "i" } }
                ]
            },
            "name username img"
        );

        if (!user) {
            return res.json({ found: false });
        }

        res.json({
            found: true,
            name: user.name,
            username: user.username,
            img: user.img
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Search failed" });
    }
});


export default router;
