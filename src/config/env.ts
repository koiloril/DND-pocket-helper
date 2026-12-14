import "dotenv/config";

function getRequiredName(name:string):string{

    const value = process.env[name];

    if(!value){
        throw new Error(
            `Environment variable ${name} is required`
        );
    }

    return value;
}

function getNumberEnv(name:string,defaultValue:number) : number{

    const value = process.env[name];

    if(!value){
        return defaultValue;
    }

    const parsed = Number(value);

    if(!Number.isSafeInteger(parsed) ||
        parsed <= 0){
        throw new Error(
            `Environment variable ${name} must be a number`
        );
    }

    return parsed;
}



export const env = {
    nodeEnv: getRequiredName("NODE_ENV"),
    port: getNumberEnv("PORT",3000),
    database:{
        host:getRequiredName("DB_HOST"),
        port:getNumberEnv("DB_PORT",3306),
        user:getRequiredName("DB_USER"),
        password:getRequiredName("DB_PASSWORD"),
        name:getRequiredName("DB_NAME")
    },

    jwtAccessSecret:getRequiredName("JWT_ACCESS_SECRET"),
    jwtExpiresIn:getNumberEnv("JWT_ACCESS_EXPIRES_IN",900)
}
