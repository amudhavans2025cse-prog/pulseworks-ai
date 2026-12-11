import winston from "winston";
import { mkdirSync } from "node:fs";

const transports = [new winston.transports.Console()];

if (process.env.NODE_ENV !== "production") {
    mkdirSync("logs", { recursive: true });
    transports.push(
        new winston.transports.File({ filename: "logs/error.log", level: "error" }),
        new winston.transports.File({ filename: "logs/combined.log" })
    );
}

const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || "info",
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json(),
        winston.format.prettyPrint()
    ),
    transports,
})

export default logger