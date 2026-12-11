import mongoose from "mongoose"

const wsUserMapSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    role:{
        type:String,
        enum:["admin","member"],
        default:"member"
    }
  }
);

const WorkspaceUserMapping = mongoose.model( "Map",wsUserMapSchema, "wsUserMaps")

export default WorkspaceUserMapping