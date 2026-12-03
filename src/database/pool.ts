import mysql from "mysql2/promise";
import { env } from "../config/env";

export const pool = mysql.createPool({
    host:env.database.host,
    port:env.database.port,
    user:env.database.user,
    password:env.database.password,
    database:env.database.name,

    waitForConnections:true,
    connectionLimit:10,
    queueLimit:0
})
