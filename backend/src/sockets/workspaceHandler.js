import Map from "../models/wsUserMap.js"

const workspaceHandler = (io) => {
    const joinRoom = async (userId, workspaceId) => {
        const isValid = await Map.exists({ userId, workspaceId })
        if(!isValid){
            return new Error("User is not a member of the workspace")
        }
        io.in(`user${userId}`).socketsJoin(`workspace${workspaceId}`)
    }
    const leaveRoom = async (userId, workspaceId) => {
        const isValid = await Map.exists({ userId, workspaceId })
        if(!isValid){
            return new Error("User is not a member of the workspace")
        }
        io.in(`user${userId}`).socketsLeave(`workspace${workspaceId}`)
    }

    const broadCastEvent = (userId, workspaceId, eventType, metaData) => {
        io.to(`workspace${workspaceId}`).emit(eventType, metaData)
    }

    return {
        joinRoom,
        leaveRoom,
        broadCastEvent
    } 
}
export default workspaceHandler