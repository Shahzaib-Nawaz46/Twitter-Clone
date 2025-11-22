import express from "express";
const router = express.Router();
import Data from "./Models/schama.js"
import { verifytoken } from "./verify-toekn.js";

router.get("/",verifytoken, async(req,res)=>{
    try{
        const userid = req.user.id
        const username = await Data.findById(userid).select("name")
        console.log(username.name)
    } catch(err){
      res.send("set your username")
    }

})

export default router