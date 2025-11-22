import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
    email: { type: String, required: true,unique:true },
    password: { type: String, required: true },
    name: { type: String },
    username: {type:String,unique:true },
     img: { type: String },
     followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
     following: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }]
}, { timestamps: true });

const Signup = mongoose.model('User', UserSchema, "signups");

export default Signup;
