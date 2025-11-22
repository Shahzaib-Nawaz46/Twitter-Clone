import express from "express";
import Data from "./Models/schama.js"
const router = express.Router()

router.post("/",async(req,res) =>{
    const {username} = req.body;
    console.log(username)
   try{
     const user = await Data.findOne({ username:username })
    
     if(user == null){
        return res.send({exists:false})
     } else {
        return res.send({exists:true})
     }
   } catch(err){
    console.log(err)
   }
})

export default router;