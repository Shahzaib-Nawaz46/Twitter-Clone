import { OAuth2Client } from "google-auth-library";
import Data from "../Routes/Models/schama.js";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken"
import 'dotenv/config';

const client = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
)

// STEP 1 — Send user to Google Login

export const googlelogin = (req, res) => {
    const url = client.generateAuthUrl({
        access_type: "offline",
        prompt: "select_account",
        scope: ["profile", "email"],
    });
    res.redirect(url);
}

// STEP 2 — Google send user back with details

export const googleCallback = async (req, res) => {
    try {

        const code = req.query.code;

        const { tokens } = await client.getToken(code);

        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID

        })
        const user = ticket.getPayload();
        let email = user.email
        const existingUser = await Data.findOne({ email });
        
        const SECRET = process.env.JWT_SECRET;
        if (!SECRET) {
            return res.status(500).json({ message: "Server misconfiguration: JWT_SECRET is missing" });
        }

        if (existingUser) {

             const token = jwt.sign({id:existingUser.id},SECRET,{expiresIn:"1h"});
               res.cookie("session_token",token,{
                httpOnly:true,
                secure:false,
                sameSite:"lax",
                maxAge:60*60*1000,
               })
               
            
            return res.redirect("/home.html")

        }

        const Newuser = new Data({
            email: user.email,
            password: user.sub,
            name: user.name
        })

        const SavedUser = await Newuser.save()

        const token = jwt.sign({id:SavedUser.id},SECRET,{expiresIn:"1h"});
        res.cookie("session_token",token,{
            httpOnly:true,
            secure:false,
            sameSite:"lax",
            maxAge:60*60*1000,
        })
        // Redirect to home; VerifyUsername middleware will route to /username.html if needed
        return res.redirect("/home.html")
    }
    catch (err) {
        console.log(err)
        return res.status(409)
    }








}
