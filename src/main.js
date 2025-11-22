import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import cookieParser from "cookie-parser";
import 'dotenv/config';

import SignUPRoute from "./backend/Routes/sign-up.js";
import logincheck from "./backend//Routes/loginCheck.js";
import { verifytoken } from "./backend/Routes/verify-toekn.js";
import profile from "./backend/Routes/profile.js"  //changing username for google auth users
import {googleCallback} from "./backend/controllers/googleController.js"
import  GoogleAuth  from "./backend/Routes/google-auth.js";
import logout from "./backend/Routes/logout.js"
import usernamecheck from "./backend/Routes/usernamecheck.js"
import {VerifyUsername} from "./backend/Routes/username.js"
import usernameInsert from "./backend/Routes/username-insert.js"
import profilechange from "./backend/Routes/profile-changing.js"
import homeRoute from "./backend/Routes/home.js"
import notificationsRoute from "./backend/Routes/notifications.js"
import messagesRoute from "./backend/Routes/messages.js"
import exploreRoute from "./backend/Routes/explore.js" 
import emailcheck from "./backend/Routes/emailcheck.js"


const app = express();
app.use(cors());
const port = process.env.PORT || 3000;
app.use(express.json());
app.use(cookieParser());
// behind Railway/Proxies, trust proxy for secure cookies and correct IPs
app.set('trust proxy', 1);

// Simple request logger to debug routing/502 issues
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });
}

// Fix for __dirname in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);




// Database connection and server start
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;

// Always start the HTTP server so static pages can load
app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

// Connect to Mongo in the background and log status (do not exit on failure)
if (!MONGO_URI) {
  console.error("Missing MONGO_URI/MONGODB_URI in environment. Set MONGO_URI or MONGODB_URI.");
} else {
  mongoose
    .connect(MONGO_URI)
    .then(() => {
      console.log("database connected");
    })
    .catch((err) => {
      console.error("Mongo connection error:", err?.message || err);
    });
}

// Routes
// Health check for Railway
app.get('/healthz', (req, res) => {
  res.status(200).send('ok');
});
app.use("/login", logincheck,);
app.use("/signup", SignUPRoute);
app.use("/profile",profile)
app.use("/auth",GoogleAuth)
app.use("/googlelogin",googleCallback)
app.use("/logout",logout)
app.use("/usernamecheck",usernamecheck)
app.use("/emailcheck", emailcheck)
app.use("/usernameinsert",usernameInsert)
app.use("/profilechange",profilechange)  //changing profile 
app.use("/home",homeRoute)  //home routes for posts
app.use("/notifications",notificationsRoute)  //notifications routes
app.use("/messages",messagesRoute)  //messages routes
app.use("/explore",exploreRoute)  //explore routes 


// Serve HTML file

app.get("/",(req, res) => {
  
  res.redirect("/login.html")



});


 app.get("/login.html", (req, res) => {
   
  res.sendFile(path.join(__dirname,  "frontend", "login.html"));


});

app.get("/sign-up.html", (req, res) => {
   
  res.sendFile(path.join(__dirname,  "frontend", "sign-up.html"));

});

app.get("/home.html",verifytoken,VerifyUsername,(req,res)=>{
    res.sendFile(path.join(__dirname,  "frontend", "home.html"));

})

app.get("/messages.html",verifytoken,(req,res)=>{
      res.sendFile(path.join(__dirname,  "frontend", "messages.html"));

})

app.get("/notification.html",verifytoken,(req,res)=>{
    res.sendFile(path.join(__dirname,  "frontend", "notification.html"));

})
app.get("/explore.html",verifytoken,(req,res)=>{
    res.sendFile(path.join(__dirname,  "frontend", "explore.html"));

})


app.use(express.static(path.join(__dirname, "frontend")))


 
