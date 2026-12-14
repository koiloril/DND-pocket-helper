CREATE DATABASE IF NOT EXISTS pocketdndhelper_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_general_ci;

USE pocketdndhelper_db;

CREATE TABLE users(
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    username VARCHAR(50) NOT NULL,

    email VARCHAR(255) NOT NULL,

    password_hash VARCHAR(255) NOT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE KEY username_unique (username),
    UNIQUE KEY email_unique (email)
)ENGINE=InnoDB;

CREATE TABLE auth_sessions(
    id CHAR(36) PRIMARY KEY,

    user_id INT UNSIGNED NOT NULL,

    expires_at DATETIME(3) NOT NULL,
    
    revoked_at DATETIME(3) DEFAULT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    INDEX idx_auth_sessions_user (user_id),
    INDEX idx_auth_sessions_expires (expires_at)

)ENGINE=InnoDB;

CREATE TABLE refresh_tokens(
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    session_id CHAR(36) NOT NULL,

    token_hash CHAR(64) NOT NULL UNIQUE,

    used_at DATETIME(3) DEFAULT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    FOREIGN KEY (session_id)
        REFERENCES auth_sessions(id)
        ON DELETE CASCADE,

    INDEX idx_refresh_tokens_session (session_id)
    
)ENGINE=InnoDB;

CREATE TABLE rooms(
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    description TEXT NULL,

    max_members INT UNSIGNED NOT NULL,

    created_by INT UNSIGNED NOT NULL,

    status ENUM('OPEN','CLOSED') NOT NULL DEFAULT 'OPEN',

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT chk_rooms_max_members
        CHECK (max_members BETWEEN 1 AND 15),
    
    CONSTRAINT fk_rooms_creator
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE CASCADE,

    INDEX idx_rooms_creator_created (created_by, created_at),
    INDEX idx_rooms_status_created (status, created_at)
)ENGINE=InnoDB;

CREATE TABLE room_members(
    room_id INT UNSIGNED NOT NULL,

    user_id INT UNSIGNED NOT NULL,

    role ENUM('HOST','PLAYER') NOT NULL DEFAULT 'PLAYER',

    joined_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY(room_id,user_id),

    UNIQUE KEY unique_user_room (user_id),
    
    CONSTRAINT fk_room_members_room
        FOREIGN KEY (room_id)
        REFERENCES rooms(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_room_members_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
)ENGINE=InnoDB;

CREATE TABLE chat_messages (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    room_id INT UNSIGNED NOT NULL,
    sender_id INT UNSIGNED NOT NULL,

    message_text VARCHAR(2000) NOT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_chat_messages_room
        FOREIGN KEY (room_id)
        REFERENCES rooms(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_chat_messages_sender
        FOREIGN KEY (sender_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    INDEX idx_chat_messages_room_id_id (room_id, id),
    INDEX idx_chat_messages_sender_id (sender_id)
) ENGINE=InnoDB;

