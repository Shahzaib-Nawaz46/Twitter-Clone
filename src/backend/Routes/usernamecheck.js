import express from "express";
import Data from "./Models/schama.js"
const router = express.Router()

router.post("/",async(req,res) =>{
    const {username} = req.body;
   try{
     const user = await Data.findOne({ username:username })
    
     if(user == null){
        return res.send({exists:false})
     } else {
        return res.send({exists:true})
     }
   } catch(err){
    return res.status(500).json({ message: "Failed to check username" })
   }
})

export default router;