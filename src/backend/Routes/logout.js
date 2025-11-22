import cookieParser from "cookie-parser";
import express from 'express';

const router = express.Router()

router.post("/", (req, res) => {
    res.clearCookie("session_token", {
        httpOnly: true,
        secure: false,
        sameSite: "strict",
         path: "/"  
    });
   return  res.redirect("/login.html")
    

})

export default router