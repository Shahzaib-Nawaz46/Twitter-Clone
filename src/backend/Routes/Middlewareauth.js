import jwt from "jsonwebtoken";
import 'dotenv/config';
const SECRET = process.env.JWT_SECRET;

export const verifytoken =(req,res,next)=>{
    const token = req.cookies.session_token
    if(!token){
    return res.status(401).json({ message: "Token missing, please login first" });}

    try{
        const decode = jwt.verify(token,SECRET)
        req.user = decode
        next()
    } catch(err){
     return res.status(403).json({ message: "Invalid or expired token" });

    }
}