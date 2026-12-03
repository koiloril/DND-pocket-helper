import { createServer } from "node:http";
import { createApp } from "./app";
import { env } from "./config/env";

const app = createApp();

const httpServer = createServer(app);

httpServer.listen(env.port,() => {
    console.log(`Server is running on port ${env.port}`);
});