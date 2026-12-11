import { Server } from "socket.io"
import socketAuth from "./socketAuth.js"
import socketHandler from "./socketHandler.js"

function initializeSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      methods: ["GET", "POST"],
    },
  })
  io.use(socketAuth)
  socketHandler(io)
  return io
}

export default initializeSockets