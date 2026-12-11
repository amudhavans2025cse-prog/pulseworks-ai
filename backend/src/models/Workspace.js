import mongoose from "mongoose";

const workSpaceSchema = new mongoose.Schema({
    name:{
            type:String,
            required:true,
            trim:true,
            maxlength:80
        },
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }
}, { timestamps: true }
);

const Workspace = mongoose.model("Workspace", workSpaceSchema, "workspaces");

export default Workspace;