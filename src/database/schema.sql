CREATE DATABASE IF NOT EXISTS pocketdndhelper_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_general_ci;

USE pocketdndhelper_db;

CREATE TABLE users(
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    username VARCHAR(50) NOT NULL,

    email VARCHAR(255) NOT NULL,

    password_hash VARCHAR(255) NOT NULL,

    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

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

    token_hash VARCHAR(255) NOT NULL UNIQUE,

    used_at DATETIME(3) DEFAULT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    FOREIGN KEY (session_id)
        REFERENCES auth_sessions(id)
        ON DELETE CASCADE,

    INDEX idx_refresh_tokens_session (session_id)
    
)ENGINE=InnoDB;
