import express from "express";
import taskRouter from "./routes/tasks.js";
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js";
import workSpaceRouter from "./routes/Workspace.js";
import cors from "cors";
import mongoose from "mongoose";
import requireAuth from "./middlewares/auth.js";
import aiRouter from "./routes/ai.js";
import aiRateLimiter from "./middlewares/rateLimit.js";
import http from "http";
import { Server } from "socket.io";
import socketAuth from "./sockets/socketAuth.js";
import socketHandler from "./sockets/socketHandler.js";
import workspaceHandler from "./sockets/workspaceHandler.js";
import logger from "./config/logger.js";
import morgan from "morgan";

const requiredEnvironmentVariables = [
  "MONGO_URL",
  "JWT_SECRET",
  "GEMINI_API_KEY",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];
const missingEnvironmentVariables = requiredEnvironmentVariables.filter(
  (name) => !process.env[name]?.trim()
);

if (missingEnvironmentVariables.length > 0) {
  logger.error(
    `Missing required environment variables: ${missingEnvironmentVariables.join(", ")}`
  );
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  logger.error("JWT_SECRET must contain at least 32 characters.");
  process.exit(1);
}

const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  logger.error("PORT must be an integer between 1 and 65535.");
  process.exit(1);
}

const frontendOrigin = (
  process.env.FRONTEND_URL || "http://localhost:5173"
).replace(/\/+$/, "");
const app = express();
const server = http.createServer(app);

app.use(
  morgan("combined", {
    stream: {
      write: (message) => logger.info(message.trim()),
    },
  })
);

const io = new Server(server, {
  cors: {
    origin: frontendOrigin,
    methods: ["GET", "POST"],
  },
});

io.use(socketAuth);
app.set("socketHandler", socketHandler(io));
app.set("workspaceHandler", workspaceHandler(io));
app.set("io", io);

app.use(cors({ origin: frontendOrigin }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    application: "PulseWorks AI",
    status: "running",
  });
});

app.use("/api/tasks", requireAuth, taskRouter);
app.use("/api/users", userRouter);
app.use("/api/auth", authRouter);
app.use("/api/ai", requireAuth, aiRateLimiter, aiRouter);
app.use("/api/workspace", requireAuth, workSpaceRouter);

app.get("/", (_req, res) => {
  res.json({
    application: "PulseWorks AI",
    status: "running",
  });
});

const stopHttpServer = () =>
  new Promise((resolve, reject) => {
    if (!server.listening) {
      resolve();
      return;
    }

    server.close((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });

const shutdown = async (signal) => {
  logger.info(`Received ${signal}; shutting down.`);
  try {
    io.disconnectSockets(true);
    await stopHttpServer();
    await mongoose.disconnect();
  } catch (error) {
    logger.error("Could not shut down cleanly.", { error: error.message });
    process.exitCode = 1;
  }
};

process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));

mongoose
  .connect(process.env.MONGO_URL)
  .then(() => {
    logger.info("MongoDB connected");
    server.listen(port, () => {
      logger.info(`API listening on port ${port}`);
    });
  })
  .catch((error) => {
    logger.error("Could not start the application", { error: error.message });
    process.exit(1);
  });
