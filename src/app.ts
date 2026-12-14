import express from "express";

import authRoutes from "./modules/auth/auth.routes";
import chatRoutes from "./modules/chat/chat.routes";
import roomsRoutes from "./modules/rooms/rooms.routes";
import userRoutes from "./modules/users/users.routes";
import healthRoutes from "./routes/health.routes";
import infoRoutes from "./routes/info.routes";

import { requestLogger } from "./middleware/request-logger";

export function createApp() {

    const app = express();
    
    app.use(express.json());
    app.use(requestLogger);

    app.use(healthRoutes);
    app.use("/api",infoRoutes);
    app.use("/api/users",userRoutes);
    
    app.use("/api/rooms",roomsRoutes);
    app.use("/api/rooms", chatRoutes);

    app.use("/api/auth/",authRoutes);
    

    return app;
}

