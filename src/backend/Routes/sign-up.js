import express from "express"
import Data from "./Models/schama.js"




const router = express.Router();

router.post("/", async(req,res)=>{
    const {email,password,name,username} = req.body
  
  if(!email || !password ){
    return res.status(400).json({ message: "Enter email and password" });
  }

    const existingUser = await Data.findOne({email});
    if (existingUser) {
        return res.status(409).json({ message: "Account with this email already exists" });
        
    }

  const Newuser = new Data ({
    email:email,
    password:password,
    name:name,
    username:username
  })
   
  try{

    const SavedUser = await Newuser.save()
    res.status(201).json({message:"new user inserted",email:email})
  } catch(err){
    return res.status(409).json({ message: "Failed to create account" })
  }
  
})

export default router;
