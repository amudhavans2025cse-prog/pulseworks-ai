import Map from "../models/wsUserMap.js";

const socketHandler = (io) => {
  io.on("connection", (socket) => {
    console.log("A user connected with id:", socket.id);
     socket.join(`user:${socket.user.userId}`);

    // socket.on("workspace:join", async (workspaceId, acknowledge) => {
    //   const reply = typeof acknowledge === "function" ? acknowledge : () => {};
    //   if (typeof workspaceId !== "string" || !workspaceId.trim()) {
    //     return reply({ ok: false, message: "Invalid workspace ID." });
    //   }

    //   try {
    //     const isMember = await Map.exists({
    //       workspaceId,
    //       userId: socket.user.userId,
    //     });
    //     if (!isMember) {
    //       return reply({ ok: false, message: "Workspace access denied." });
    //     }

    //     for (const room of socket.rooms) {
    //       if (room.startsWith("workspace:")) {
    //         await socket.leave(room);
    //       }
    //     }
    //     await socket.join(`workspace:${workspaceId}`);
    //     return reply({ ok: true });
    //   } catch (error) {
    //     console.error("Could not join workspace socket room:", error.message);
    //     return reply({
    //       ok: false,
    //       message: "Unable to join workspace updates.",
    //     });
    //   }
    // });

    socket.on("sendMessage", (message) => {
      console.log("Received message:", message);
      socket.emit("receiveMessage", {
        response: "Message received successfully",
        data: message,
      });
    });

    socket.on("disconnect", () => {
      console.log("A user disconnected:", socket.id);
    });
  });
};

export default socketHandler
