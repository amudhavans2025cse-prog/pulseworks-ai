import express from "express";
import taskRouter from './routes/tasks.js'
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js"
import workSpaceRouter from "./routes/Workspace.js";
import cors from "cors" 
import mongoose from "mongoose"
import requireAuth from "./middlewares/auth.js";
import aiRouter from "./routes/ai.js"
import aiRateLimiter from "./middlewares/rateLimit.js";
import http from "http"
import {Server} from "socket.io"

import socketAuth from "./sockets/socketAuth.js";
import socketHandler from "./sockets/socketHandler.js";
import workspaceHanlder from "./sockets/workspaceHandler.js";
import logger from "./config/logger.js"
import morgan from "morgan"

const app=express();
app.use(morgan('combined',{
    stream: {
        write: (message) => logger.info(message.trim()),
    }
}))
const server = http.createServer(app)

const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        methods: ["GET", "POST"],
    },
})

io.use(socketAuth)
const socketActions = socketHandler(io);
const workspaceActions = workspaceHanlder(io);
app.set("socketHandler", socketActions);
app.set("workspaceHandler", workspaceActions);
app.set("io", io);

app.use(cors())
app.use(express.json())

//Middleware

app.use((req,res,next)=>{
    logger.info(`Received request: ${req.method} ${req.path}`);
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
app.use("/api/ai", requireAuth, aiRateLimiter ,aiRouter);
app.use("/api/workspace",requireAuth, workSpaceRouter)

app.get("/",(req,res)=>{
    res.json({
        Name:"Arun",
    });
});

mongoose.connect(process.env.MONGO_URL).then(()=>{
    logger.info("MongoDB connected");
    server.listen(3000,()=>{
        logger.info("API running at http://localhost:3000");
    });
}).catch((error)=>{
    logger.error("Could not start the application", { error: error.message });
    process.exit(1)
})