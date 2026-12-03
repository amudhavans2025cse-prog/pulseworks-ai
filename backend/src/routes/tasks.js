import {Router} from "express"
import mongoose from "mongoose"
import multer from "multer"
import {v2 as cloudinary} from "cloudinary"
import Task from "../models/Task.js"
const router=Router()

const allowedImageTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/avif"
])

const attachmentUpload = multer({
    storage:multer.memoryStorage(),
    limits:{fileSize:10*1024*1024,files:5},
    fileFilter:(_req,file,callback)=>{
        if(!allowedImageTypes.has(file.mimetype)){
            return callback(new Error("Unsupported image type. Upload JPEG, PNG, GIF, WebP, or AVIF images."))
        }
        callback(null,true)
    }
})

const parseAttachments = (req,res,next)=>{
    attachmentUpload.array("attachments",5)(req,res,(error)=>{
        if(!error) return next()
        if(error instanceof multer.MulterError && error.code==="LIMIT_FILE_SIZE"){
            return res.status(400).json({message:"Each attachment must be 10 MB or smaller."})
        }
        return res.status(400).json({message:error.message})
    })
}

const uploadToCloudinary = (file,folder)=>new Promise((resolve,reject)=>{
    cloudinary.uploader.upload_stream({
        resource_type:"image",
        folder,
        use_filename:true,
        unique_filename:true,
        filename_override:file.originalname
    },(error,result)=>{
        if(error) return reject(error)
        if(!result) return reject(new Error("Cloudinary returned no upload result."))
        resolve(result)
    }).end(file.buffer)
})

const removeUploadedFiles = async (uploadedFiles)=>{
    const results=await Promise.allSettled(
        uploadedFiles.map(({result})=>cloudinary.uploader.destroy(
            result.public_id,
            {resource_type:"image"}
        ))
    )
    results.forEach((result)=>{
        if(result.status==="rejected"){
            console.error(
                "Could not clean up a Cloudinary upload:",
                result.reason?.message ?? result.reason
            )
        }
    })
}
// let tasks=[
//     {
//     id:1,
//     title:"Study js",
//     description:"",
//     status:"todo",
//     owner:"Alex"
//     },{
//         id:2,
//         title:"Create Frontend Modules",
//         description:"",
//         status:"todo",   
//         owner:"Alex"
//     }
// ]

// let nextId=3
router.get('/',(req,res)=>{
    Task.find({userId:req.user.userId}).then((result)=>{
        console.log('res =>',res)
        res.json(result)
    }).catch((err)=>{
        console.log('err =>',err)
        res.status(400).json(err)
    })
});

router.get('/:id',(req,res)=>{
    if(!mongoose.isValidObjectId(req.params.id)){
        return res.status(400).json({message:"Invalid task ID."})
    }

    Task.findOne({_id:req.params.id,userId:req.user.userId}).then((result)=>{
        if(!result){
            return res.status(404).json({message:"Task not found."})
        }
        res.json(result)
    }).catch((error)=>{
        console.error("Could not load task details:",error.message)
        res.status(500).json({message:"Unable to load task details."})
    })
});

router.post("/:id/attachments",parseAttachments,async(req,res)=>{
    if(!req.files?.length){
        return res.status(400).json({message:"Select at least one attachment to upload."})
    }
    if(!mongoose.isValidObjectId(req.params.id)){
        return res.status(400).json({message:"Invalid task ID."})
    }

    let task
    try{
        task=await Task.findOne({_id:req.params.id,userId:req.user.userId})
    }catch(error){
        console.error("Could not find task for attachment upload:",error.message)
        return res.status(500).json({message:"Unable to find the task."})
    }
    if(!task){
        return res.status(404).json({message:"Task not found."})
    }

    const requiredCloudinaryVariables=[
        "CLOUDINARY_CLOUD_NAME",
        "CLOUDINARY_API_KEY",
        "CLOUDINARY_API_SECRET"
    ]
    const missingVariables=requiredCloudinaryVariables.filter((name)=>!process.env[name])
    if(missingVariables.length){
        return res.status(503).json({
            message:`Cloudinary is not configured. Set ${missingVariables.join(", ")} in the backend environment.`
        })
    }

    cloudinary.config({
        cloud_name:process.env.CLOUDINARY_CLOUD_NAME,
        api_key:process.env.CLOUDINARY_API_KEY,
        api_secret:process.env.CLOUDINARY_API_SECRET,
        secure:true
    })

    const uploadedFiles=[]
    try{
        for(const file of req.files){
            const result=await uploadToCloudinary(file,`pulseworks/tasks/${task._id}`)
            uploadedFiles.push({file,result})
        }
    }catch(error){
        await removeUploadedFiles(uploadedFiles)
        console.error("Cloudinary attachment upload failed:",error.message)
        return res.status(502).json({message:"Unable to upload attachments to Cloudinary."})
    }

    task.attachments.push(...uploadedFiles.map(({file,result})=>({
        name:file.originalname,
        url:result.secure_url,
        publicId:result.public_id,
        resourceType:result.resource_type,
        bytes:result.bytes,
        format:result.format
    })))

    try{
        await task.save()
    }catch(error){
        await removeUploadedFiles(uploadedFiles)
        console.error("Could not save task attachments:",error.message)
        return res.status(500).json({message:"Unable to save attachments to the task."})
    }

    return res.status(201).json({task})
})

router.post("/",(req,res)=>{
    const {title, description='',status='To do',owner} = req.body;
    Task.insertOne({
        title:title,
        description:description,
        status:status,
        owner:owner,
        userId:req.user.userId
    })
    .then((result)=>{
        res.status(201).json(result)
    }).catch((err)=>{
        res.status(400).json({message: err.message})
    })
})

router.delete('/:id',(req,res)=>{
    Task.findByIdAndDelete(req.params.id).then((result)=>{
        if(!result)
        {
            res.status(404).json({message:"Task not found"})
        }
        res.json({message:"Deleted successfully",tasks:result})
    }).catch((err)=>{
        res.status(400).json({error: err})
    })
});

router.put("/:id", (req, res) => {
  Task.findByIdAndUpdate(
    req.params.id,
    {$set: req.body},
    { returnDocument: "after",runValidators:true }
  )
    .then((result) => {
      if (!result) {
        return res.status(404).json({ message: "Task not found" });
      }

      res.json({
        message: "Task updated successfully",
        task: result
      });
    })
    .catch((err) => {
      res.status(400).json({ error: err.message });
    });
});


export default router;