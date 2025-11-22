import express from "express"
const router = express.Router()
import Data from "./Models/schama.js"
import jwt from "jsonwebtoken";
import 'dotenv/config';

const SECRET = process.env.JWT_SECRET;

export const VerifyUsername = ( async (req,res,next) =>{
   try{
      const token = req.cookies?.session_token;
       const decode = jwt.verify(token,SECRET)
       const id = decode.id
       
        const user = await Data.findById( id )
       console.log(user.username)
        if(user.username == null){
            return res.redirect("/username.html")
           

        } else {
         next()
          
          
           
        }
      } catch(err){
       console.log(err)
      }
})