import http from "http";
import { Server } from "socket.io";

const server = http.createServer();
const io = new Server(server);

io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);
    //io.emit("connection_message", "Welcome to the Socket.IO server!");
    
    socket.on("send_message", (data) => {
        console.log("Received message:", data);
        socket.broadcast.emit("receive_message", 
            {
                message: data.message,
                response: "Message received successfully"
            }
        );
    });

    socket.on("disconnect", () => {
        console.log("A user disconnected:", socket.id);
    });

});



server.listen(3000, () => {
    console.log("Socket.IO server is running on port 3000");
});