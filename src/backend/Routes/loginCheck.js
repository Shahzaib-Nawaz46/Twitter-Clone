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

   const token = jwt.sign({id:user.id},SECRET,{expiresIn:"1h"});
   res.cookie("session_token",token,{
    httpOnly:true,
    secure:false,
    sameSite:"lax",
    maxAge:60*60*1000,
   })
   
  res.sendStatus(200)
    
   
});


export default router;
