import jwt from "jsonwebtoken";
import 'dotenv/config';

const SECRET = process.env.JWT_SECRET;

export const verifytoken = (req,res,next)=>{
    try{

        const token = req.cookies?.session_token;
        if(!token){
          
            return res.status(401).json({message:"token not found please login"})
        }
        const decode = jwt.verify(token,SECRET)
        req.user = decode
        next()
    } catch(err){
      

       return res.send(err)
    }

}