import rateLimit from "express-rate-limit"

const aiRateLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 5,
    keyGenerator: (req)=>{
        return req.user.userId;
    },
    handler: (_req, res)=>{
        res.status(429).json({message:"Too many requests, please try again later"});
    }
})

export default aiRateLimiter;