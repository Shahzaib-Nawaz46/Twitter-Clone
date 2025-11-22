import Data from "./Models/schama.js";
import jwt from "jsonwebtoken";
import express from "express";
import 'dotenv/config';

const router = express.Router();
const SECRET = process.env.JWT_SECRET;

router.post("/", async (req, res) => {
  let responseSent = false;

  try {
    const username = req.body.username;

    if (!username) {
      responseSent = true;
      return res.status(400).json({ error: "Enter a username" });
    }

    const token = req.cookies?.session_token;
    if (!token) {
      responseSent = true;
      return res.status(401).json({ error: "No token found" });
    }

    let decode;
    try {
      decode = jwt.verify(token, SECRET);
    } catch (err) {
      responseSent = true;
      return res.status(401).json({ error: "Invalid token" });
    }

    const id = decode.id;

    const updatedUser = await Data.findByIdAndUpdate(
      id,
      { $set: { username } },
      { new: true }
    );

    responseSent = true;
    return res.redirect("/home.html")

  } catch (err) {
    console.log("ERROR:", err);

    if (!responseSent) {
      return res.status(500).json({ error: "Server error" });
    }
  }
});

export default router;
