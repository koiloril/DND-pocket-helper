import jwt from "jsonwebtoken";
import type { Server as SocketIOServer } from "socket.io";
import type { SocketData } from "./socket.type";

import { env } from "../config/env";

import { getActiveSessionById } from "../modules/sessions/sessions.repository";

export function registerSocketMiddleware(
    io:SocketIOServer<any , any, any, SocketData>
):void{
    io.use(async (socket,next) => {
        const token = socket.handshake.auth?.token;

        if(!token || typeof token !== "string"){
            return next(new Error("UNAUTHORIZED"))
        }

        let userId:number;
        let sessionId:string;

        try{
            const decoded = jwt.verify(
                token,
                env.jwtAccessSecret,
                {
                    algorithms:["HS256"]
                }
            );

            if(
                typeof decoded === "string" ||
                typeof decoded.sub !== "string" ||
                typeof decoded.sid !== "string"
            ){
                return next(new Error("UNAUTHORIZED"));
            }

            userId = Number(decoded.sub);
            sessionId = decoded.sid;

            if (!Number.isSafeInteger(userId) || userId <= 0){
                return next(new Error("UNAUTHORIZED"));
            }    
        }catch{
            return next(new Error("UNAUTHORIZED"));
        }

        let activeSession;

        try{
            activeSession = await getActiveSessionById(sessionId);
        }catch(error){
            console.error("Socket session lookup failed:", error);

            return next(new Error("AUTHENTICATION_UNAVAILABLE"));
        }

        if(!activeSession || activeSession.user_id !== userId){
            return next(new Error("UNAUTHORIZED"))
        }

            socket.data.userId = userId;
            socket.data.sessionId = sessionId;
        
            return next();
    })
}