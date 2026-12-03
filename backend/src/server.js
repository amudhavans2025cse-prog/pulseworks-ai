import express, { application } from "express";
import taskRouter from './routes/tasks.js'
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js"
import cors from "cors" 
import mongoose from "mongoose"
import requireAuth from "./middlewares/auth.js";
const app=express();
app.use(express.json());//Builtin middle to parse the JSON to JS objects to  process the data 
app.use(cors())

//Middleware

app.use((req,res,next)=>{
    console.log("Recieved Request:",req.method,req.path);
    next();// if we dont add next() then the request is always in pending status,it must be present inside a middleware
})


app.get("/api/health",(req,res)=>{
    res.json({
        application:"PulseWorks AI",
        status:"running"
    });
});


app.use('/api/tasks', requireAuth, taskRouter);
app.use("/api/users", userRouter);
app.use("/api/auth", authRouter);

app.get("/",(req,res)=>{
    res.json({
        Name:"Arun",
    });
});

// app.listen(3000, () =>{
//     console.log("API running at http://localhost:3000");
// })


mongoose.connect(process.env.MONGO_URL).then(()=>{
    console.log("MongoDB connected");
    app.listen(3000,()=>{
        console.log(`API running at http://localhost:3000`);
    });
}).catch((error)=>{
    console.error("Could not start the application:",error.message);
    process.exit(1)
})


