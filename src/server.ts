import { createServer } from "node:http";

import { createApp } from "./app";
import { env } from "./config/env";
import { checkDataBaseConnetion } from "./database/connection";

const app = createApp();

const httpServer = createServer(app);

async function startSever() {
    try{
        await checkDataBaseConnetion();
        httpServer.listen(env.port,() => {
        console.log(`Server is running on port ${env.port}`);
    })
    }catch(error){
        console.log("Server startup failed:",error);
        process.exit(1);
    }
}

startSever();

