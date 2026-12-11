import { Router } from "express"
import mongoose from "mongoose"
import { analyzeContent } from "../../ai/gemini-test.js";
import Task from "../models/Task.js"
import Map from "../models/wsUserMap.js"

const router= Router()
const defaultTaskPrompt = "Explain the task clearly, including its purpose, key work, and expected outcome."

router.post("/analyse",async(req,res)=>{
    const content=req.body.content;
    console.log("The message body is :",req.body)
    if(!content || content.trim()===""){
        return res.status(400).json({message:"Content is required"})
    }
    const result=await analyzeContent(content);
    res.json({message: "Analyze content", result});

})
router.post("/analyse/:taskId", async(req,res)=>{
    const taskId = req.params.taskId;
    if(!mongoose.isValidObjectId(taskId)){
        return res.status(400).json({message:"Invalid task ID."})
    }

    const customPrompt = req.body?.prompt;
    if(customPrompt !== undefined && typeof customPrompt !== "string"){
        return res.status(400).json({message:"Prompt must be text."})
    }

    let task;
    try{
        task = await Task.findById(taskId)
    }catch(error){
        console.error("Could not load task for summarization:",error.message)
        return res.status(500).json({message:"Unable to load the task."})
    }
    if(!task){
        return res.status(404).json({message:"Task not found."})
    }
    if(!await Map.exists({workspaceId:task.workspaceId,userId:req.user.userId})){
        return res.status(403).json({message:"You are not a member of this task's workspace."})
    }

    const description = task.description?.trim();
    if(!description){
        return res.status(400).json({message:"Add a task description before summarizing."})
    }

    const prompt = customPrompt?.trim() || defaultTaskPrompt;
    const content = `${prompt}\n\nUse only the task description below. Do not analyze or infer anything from attachments.\n\nTask description:\n${description}`;
    try{
        const result = await analyzeContent(content);
        return res.json({message:"Task summarized.",result})
    }catch(error){
        console.error("Could not summarize task:",error.message)
        return res.status(502).json({message:"Unable to summarize this task right now."})
    }
})

export default router;