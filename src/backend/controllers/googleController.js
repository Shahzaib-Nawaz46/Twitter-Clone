import { OAuth2Client } from "google-auth-library";
import Data from "../Routes/Models/schama.js";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken"
import 'dotenv/config';

function getBaseUrl(req) {
    const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'http').toString();
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    return `${proto}://${host}`;
}

function makeOAuthClient(redirectUri) {
    return new OAuth2Client(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        redirectUri
    );
}

// STEP 1 — Send user to Google Login

export const googlelogin = (req, res) => {
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${getBaseUrl(req)}/auth/google/callback`;
    const client = makeOAuthClient(redirectUri);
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
        const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${getBaseUrl(req)}/auth/google/callback`;
        const client = makeOAuthClient(redirectUri);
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

        const isProd = process.env.NODE_ENV === 'production';
        const cookieOptions = {
            httpOnly: true,
            secure: isProd,
            sameSite: isProd ? 'none' : 'lax',
            maxAge: 60 * 60 * 1000,
        };

        if (existingUser) {

             const token = jwt.sign({id:existingUser.id},SECRET,{expiresIn:"1h"});
               res.cookie("session_token",token,cookieOptions)
               
            
            return res.redirect("/home.html")

        }

        const Newuser = new Data({
            email: user.email,
            password: user.sub,
            name: user.name
        })

        const SavedUser = await Newuser.save()

        const token = jwt.sign({id:SavedUser.id},SECRET,{expiresIn:"1h"});
        res.cookie("session_token",token,cookieOptions)
        // Redirect to home; VerifyUsername middleware will route to /username.html if needed
        return res.redirect("/home.html")
    }
    catch (err) {
        console.log(err)
        return res.status(409)
    }







}
