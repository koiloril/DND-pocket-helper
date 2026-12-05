
interface MySqlError extends Error{
    code?:string
}

function isMySqlError(error:unknown): error is MySqlError{
    return (
        error instanceof Error &&
        "code" in error &&
        typeof error.code === "string"
    );
}

export function handleDuplicateEntry(error:unknown): never{
    if(
        isMySqlError(error) &&
        error.code === "ER_DUP_ENTRY"
    ){
        if(error.message.includes("email_unique")){
            throw new Error("EMAIL_ALREADY_EXISTS")
        }

        if(error.message.includes("username_unique")){
            throw new Error("USERNAME_ALREADY_EXISTS")
        }
    }

    throw error;
}