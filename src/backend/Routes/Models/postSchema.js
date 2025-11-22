import mongoose from "mongoose";

const PostSchema = new mongoose.Schema({
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true },
    image: { type: String },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    comments: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        content: { type: String, required: true },
        createdAt: { type: Date, default: Date.now }
    }],
    retweets: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    retweetedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // if this is a retweet, who retweeted it
    originalPost: { type: mongoose.Schema.Types.ObjectId, ref: "Post" } // reference to original post if retweet
}, { timestamps: true });

const Post = mongoose.model('Post', PostSchema, "posts");

export default Post;

