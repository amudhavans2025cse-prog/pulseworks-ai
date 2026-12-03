import jwt from "jsonwebtoken"
const requireAuth = (req,res,next)=>{
    const header = req.headers.authorization;
    if(!header || !header.startsWith("Bearer")){
        return res.status(401).json({message:"Login required"})
    }
    const token = header.split(" ")[1];
    try{
        req.user = jwt.verify(token,process.env.JWT_SECRET);
        next();
    }
    catch(err){
        console.log(err);
        res.status(401).json({message:"Invalid or expired token"})
    }
}

export default requireAuth;