CREATE TABLE user (
                      id BIGINT PRIMARY KEY AUTO_INCREMENT,
                      name VARCHAR(100) NOT NULL,
                      email VARCHAR(150) UNIQUE NOT NULL,
                      password VARCHAR(255) NOT NULL,
                      age INT,
                      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);