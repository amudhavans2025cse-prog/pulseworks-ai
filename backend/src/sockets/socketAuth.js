import jwt from "jsonwebtoken"

export function socketAuth(socket, next) {
    const token = socket.handshake.auth?.token

    if (typeof token !== "string" || !token) {
        return next(new Error("Not authenticated"));
    }

    try {
        socket.user = jwt.verify(token, "some-random-long-string");
        return next();
    } catch {
        return next(new Error("Invalid or expired token."));
    }
}
export default socketAuth