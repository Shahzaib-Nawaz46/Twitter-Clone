import express from "express";
import Data from "./Models/schama.js";
import jwt from "jsonwebtoken"
import cookieParser from "cookie-parser";
import path from "path"
import { fileURLToPath } from "url";
import 'dotenv/config';

const router = express.Router();
const SECRET = process.env.JWT_SECRET;


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


router.post("/", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Enter email and password" });
  }

  const user = await Data.findOne({ email });

  if (!user) {
    return res.status(404).json({ message: "Email not found" });
  }

  if (user.password !== password) {
    return res.status(401).json({ message: "Incorrect password" });
  }

  //saving data
  if (!SECRET) {
    return res.status(500).json({ message: "Server misconfiguration: JWT_SECRET is missing" });
  }
  try {
    const token = jwt.sign({id:user.id},SECRET,{expiresIn:"1h"});
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie("session_token",token,{
      httpOnly:true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge:60*60*1000,
    })
    return res.status(200).json({ ok: true })
  } catch (e) {
    return res.status(500).json({ message: "Failed to create session" });
  }
    
   
});


export default router;
