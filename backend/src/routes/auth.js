import {Router} from "express"
import bcrypt from "bcrypt"
import User from "../models/User.js"
import jwt from "jsonwebtoken"

const router = Router()

router.post("/register",async(req,res)=>{
    const {name,email,password} = req.body
    if(!name || !email ||!password) {
        return res.status(400).json({message:"Name , email and password are required"})
    }
    if(password.length<8)
    {
        return res.status(400).json({message:"Password must be at least 8 characters"})
    }

    const passwordHash = await bcrypt.hash(password,10);

    const user = await User.create({name, email, passwordHash});

    res.status(201).json({
        message:"Account created",
        user: user
    })

})


router.post("/login",async(req,res)=>{
    const{email,password}=req.body;
    if(!email || !password) {
        return res.status(400).json({message:"Email and password are required"});
    }
    const user = await User.findOne({email:email.toLowerCase()});
    if(!user)
    {
        return res.status(401).json({message:"Invalid email or password"});
    }
    const isMatch = await bcrypt.compare(password,user.passwordHash);
    if(!isMatch)
    {
        return res.status(401).json({message:"Invalid email or password"});
    }
    const token = jwt.sign(
        {userId:user._id,role:user.role},
        'some-random-long-string',
        {expiresIn:"1d"}
    );
    res.json({token,user})
})
export default router