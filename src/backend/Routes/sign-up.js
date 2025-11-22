import express from "express"
import Data from "./Models/schama.js"




const router = express.Router();

router.post("/", async(req,res)=>{
    const {email,password,name,username} = req.body
  
  if(!email || !password ){
    res.send("enter email and password")
  }

    const existingUser = await Data.findOne({email});
    if (existingUser) {
        console.log("exist mail")
        return res.status(409).send("Account already exists");
        
    }

  const Newuser = new Data ({
    email:email,
    password:password,
    name:name,
    username:username
  })
   
  try{

    const SavedUser = await Newuser.save()
    res.status(201).json({message:"new user inserted",email:"email"})
    console.log("data insetred")
  } catch(err){
    console.log("something else",err)
    res.status(409)
  }
  
})

export default router;
