import express from "express";
const router = express.Router();
import Post from "./Models/postSchema.js";
import Data from "./Models/schama.js";
import { verifytoken } from "./verify-toekn.js";
import mongoose from "mongoose";

// Get all posts (for explore page - trending/popular)
router.get("/posts", verifytoken, async (req, res) => {
    try {
        const currentUserId = req.user.id;

        // Get all posts sorted by engagement (likes + comments + retweets)
        const posts = await Post.find({})
            .populate('author', 'name username img')
            .sort({ createdAt: -1 })
            .limit(100);

        // Calculate engagement score and format
        const formattedPosts = posts.map(post => {
            const isLiked = post.likes.some(id => String(id) === String(currentUserId));
            const isRetweeted = post.retweets.some(id => String(id) === String(currentUserId));
            const engagementScore = post.likes.length + post.comments.length * 2 + post.retweets.length * 3;

            return {
                _id: post._id,
                author: {
                    name: post.author.name,
                    username: post.author.username,
                    img: post.author.img || "https://i.pravatar.cc/48"
                },
                content: post.content,
                image: post.image,
                likes: post.likes.length,
                isLiked,
                comments: post.comments.length,
                retweets: post.retweets.length,
                isRetweeted,
                createdAt: post.createdAt,
                engagementScore
            };
        }).sort((a, b) => b.engagementScore - a.engagementScore);

        res.json({ posts: formattedPosts });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to load posts" });
    }
});

// Search posts
router.get("/search", verifytoken, async (req, res) => {
    try {
        const { q } = req.query;
        const currentUserId = req.user.id;

        if (!q || q.trim() === "") {
            return res.json({ posts: [] });
        }

        const searchRegex = new RegExp(q, 'i');
        const posts = await Post.find({
            content: searchRegex
        })
            .populate('author', 'name username img')
            .sort({ createdAt: -1 })
            .limit(50);

        const formattedPosts = posts.map(post => {
            const isLiked = post.likes.some(id => String(id) === String(currentUserId));
            const isRetweeted = post.retweets.some(id => String(id) === String(currentUserId));

            return {
                _id: post._id,
                author: {
                    name: post.author.name,
                    username: post.author.username,
                    img: post.author.img || "https://i.pravatar.cc/48"
                },
                content: post.content,
                image: post.image,
                likes: post.likes.length,
                isLiked,
                comments: post.comments.length,
                retweets: post.retweets.length,
                isRetweeted,
                createdAt: post.createdAt
            };
        });

        res.json({ posts: formattedPosts });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to search posts" });
    }
});

// Get suggested users (users to follow)
router.get("/suggestions", verifytoken, async (req, res) => {
    try {
        const currentUserId = req.user.id;

        const currentUser = await Data.findById(currentUserId);
        const followingIds = currentUser?.following || [];

        // Get users not already followed
        const followingObjectIds = followingIds.map(id => new mongoose.Types.ObjectId(id));
        const users = await Data.aggregate([
            { 
                $match: { 
                    $and: [
                        { _id: { $ne: new mongoose.Types.ObjectId(currentUserId) } },
                        { _id: { $nin: followingObjectIds } }
                    ]
                } 
            },
            { $sample: { size: 10 } },
            { $project: { name: 1, username: 1, img: 1, followers: 1 } }
        ]);

        const formattedUsers = users.map(user => ({
            _id: user._id,
            name: user.name,
            username: user.username,
            img: user.img || "https://i.pravatar.cc/48",
            followersCount: Array.isArray(user.followers) ? user.followers.length : 0
        }));

        res.json({ users: formattedUsers });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to load suggestions" });
    }
});

export default router;

