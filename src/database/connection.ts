import { pool } from "./pool";

export async function checkDataBaseConnetion(): Promise<void>{
    try{
        const connection =await pool.getConnection();

        try{
            await connection.ping();
            console.log("DataBase connected successfully")
        }finally{
            connection.release();
        }
    }catch(error){
        console.log("DataBase connection failed:",error);
        throw error;
    }
}