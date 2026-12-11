import { Server } from "socket.io"
import socketAuth from "./socketAuth.js"
import socketHandler from "./socketHandler.js"

function initializeSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || true,
      methods: ["GET", "POST"],
    },
  })
  io.use(socketAuth)
  socketHandler(io)
  return io
}

export default initializeSockets