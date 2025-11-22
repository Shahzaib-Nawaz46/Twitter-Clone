import express from "express";
const router = express.Router();
import Data from "./Models/schama.js";
import Post from "./Models/postSchema.js";
import Notification from "./Models/notificationSchema.js";
import { verifytoken } from "./verify-toekn.js";

// Helper to format posts consistently (feed, profile, user profile)
function formatPostsForResponse(posts, currentUserId) {
    return posts.map((post) => {
        const isLiked = post.likes.some((id) => String(id) === String(currentUserId));
        const isRetweeted = post.retweets.some((id) => String(id) === String(currentUserId));

        return {
            _id: post._id,
            author: {
                name: post.author.name,
                username: post.author.username,
                img: post.author.img || "https://i.pravatar.cc/48",
            },
            content: post.content,
            image: post.image,
            likes: post.likes.length,
            isLiked,
            comments: post.comments.length,
            retweets: post.retweets.length,
            isRetweeted,
            createdAt: post.createdAt,
        };
    });
}

// Get all posts (feed)
router.get("/posts", verifytoken, async (req, res) => {
    try {
        const currentUserId = req.user.id;

        // Get posts from users the current user follows, plus their own posts
        // If user has no follows, show all posts
        const currentUser = await Data.findById(currentUserId);
        const followingIds = currentUser?.following || [];

        let query = {};
        if (followingIds.length > 0) {
            const feedUserIds = [currentUserId, ...followingIds];
            query = { author: { $in: feedUserIds } };
        }
        // If no follows, show all posts (empty query means all)

        const posts = await Post.find(query)
            .populate("author", "name username img")
            .sort({ createdAt: -1 })
            .limit(50);

        const formattedPosts = formatPostsForResponse(posts, currentUserId);

        res.json({ posts: formattedPosts });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to load posts" });
    }
});

// Get posts for the currently logged-in user (for own profile page)
router.get("/my-posts", verifytoken, async (req, res) => {
    try {
        const currentUserId = req.user.id;

        const posts = await Post.find({ author: currentUserId })
            .populate("author", "name username img")
            .sort({ createdAt: -1 })
            .limit(50);

        const formattedPosts = formatPostsForResponse(posts, currentUserId);

        res.json({ posts: formattedPosts });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to load user posts" });
    }
});

// Get posts for a specific user by username (for public profile page)
router.get("/user-posts/:username", verifytoken, async (req, res) => {
    try {
        const currentUserId = req.user.id;
        const raw = req.params.username;

        if (!raw) {
            return res.status(400).json({ message: "Username is required" });
        }

        const username = raw.startsWith("@") ? raw : `@${raw}`;

        const user = await Data.findOne({ username }, "_id");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const posts = await Post.find({ author: user._id })
            .populate("author", "name username img")
            .sort({ createdAt: -1 })
            .limit(50);

        const formattedPosts = formatPostsForResponse(posts, currentUserId);

        res.json({ posts: formattedPosts });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to load user posts" });
    }
});

// Create a new post
router.post("/posts", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { content, image } = req.body;

        if (!content || content.trim() === "") {
            return res.status(400).json({ message: "Post content is required" });
        }

        const post = new Post({
            author: userId,
            content: content.trim(),
            image: image || null
        });

        await post.save();
        
        const populatedPost = await Post.findById(post._id)
            .populate('author', 'name username img');

        res.status(201).json({
            message: "Post created successfully",
            post: {
                _id: populatedPost._id,
                author: {
                    name: populatedPost.author.name,
                    username: populatedPost.author.username,
                    img: populatedPost.author.img || "https://i.pravatar.cc/48"
                },
                content: populatedPost.content,
                image: populatedPost.image,
                likes: 0,
                isLiked: false,
                comments: 0,
                retweets: 0,
                isRetweeted: false,
                createdAt: populatedPost.createdAt
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to create post" });
    }
});

// Like/Unlike a post
router.post("/posts/:postId/like", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { postId } = req.params;

        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        const isLiked = post.likes.some(id => String(id) === String(userId));

        if (isLiked) {
            // Unlike
            post.likes = post.likes.filter(id => String(id) !== String(userId));
            
            // Remove notification
            await Notification.findOneAndDelete({
                user: post.author,
                from: userId,
                type: 'like',
                post: postId
            });
        } else {
            // Like
            post.likes.push(userId);
            
            // Create notification (don't notify if user likes their own post)
            if (String(post.author) !== String(userId)) {
                await Notification.create({
                    user: post.author,
                    from: userId,
                    type: 'like',
                    post: postId
                });
            }
        }

        await post.save();

        res.json({
            message: isLiked ? "Post unliked" : "Post liked",
            likes: post.likes.length,
            isLiked: !isLiked
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to like/unlike post" });
    }
});

// Add a comment to a post
router.post("/posts/:postId/comment", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { postId } = req.params;
        const { content } = req.body;

        if (!content || content.trim() === "") {
            return res.status(400).json({ message: "Comment content is required" });
        }

        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        post.comments.push({
            user: userId,
            content: content.trim()
        });

        await post.save();

        // Get user info for the comment
        const user = await Data.findById(userId, 'name username img');
        
        const newComment = post.comments[post.comments.length - 1];
        
        // Create notification (don't notify if user comments on their own post)
        if (String(post.author) !== String(userId)) {
            await Notification.create({
                user: post.author,
                from: userId,
                type: 'comment',
                post: postId,
                comment: content.trim()
            });
        }

        res.status(201).json({
            message: "Comment added successfully",
            comment: {
                _id: newComment._id,
                user: {
                    name: user.name,
                    username: user.username,
                    img: user.img || "https://i.pravatar.cc/48"
                },
                content: newComment.content,
                createdAt: newComment.createdAt
            },
            commentsCount: post.comments.length
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to add comment" });
    }
});

// Get comments for a post
router.get("/posts/:postId/comments", verifytoken, async (req, res) => {
    try {
        const { postId } = req.params;

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        // Populate user for each comment
        await post.populate('comments.user', 'name username img');

        const formattedComments = post.comments.map(comment => ({
            _id: comment._id,
            user: {
                name: comment.user?.name || "Unknown",
                username: comment.user?.username || "@unknown",
                img: comment.user?.img || "https://i.pravatar.cc/48"
            },
            content: comment.content,
            createdAt: comment.createdAt
        }));

        res.json({ comments: formattedComments });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to load comments" });
    }
});

// Retweet a post
router.post("/posts/:postId/retweet", verifytoken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { postId } = req.params;

        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        const isRetweeted = post.retweets.some(id => String(id) === String(userId));

        if (isRetweeted) {
            // Unretweet
            post.retweets = post.retweets.filter(id => String(id) !== String(userId));
            
            // Remove notification
            await Notification.findOneAndDelete({
                user: post.author,
                from: userId,
                type: 'retweet',
                post: postId
            });
        } else {
            // Retweet
            post.retweets.push(userId);
            
            // Create notification (don't notify if user retweets their own post)
            if (String(post.author) !== String(userId)) {
                await Notification.create({
                    user: post.author,
                    from: userId,
                    type: 'retweet',
                    post: postId
                });
            }
        }

        await post.save();

        res.json({
            message: isRetweeted ? "Post unretweeted" : "Post retweeted",
            retweets: post.retweets.length,
            isRetweeted: !isRetweeted
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Failed to retweet post" });
    }
});

export default router;