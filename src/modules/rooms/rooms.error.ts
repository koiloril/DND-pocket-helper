interface MySqlError extends Error{
    code?:string;
}

function isMySqlError(error:unknown):error is MySqlError{
    return(error instanceof Error &&
        "code" in error &&
        typeof error.code === "string"
    )
}
export function handleRoomDuplicateEntry(error: unknown): never{
    if(isMySqlError(error) &&
    error.code === "ER_DUP_ENTRY"){
        throw new Error("USER_ALREADY_IN_ROOM")
    }

    throw error;
}
