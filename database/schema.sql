CREATE DATABASE IF NOT EXISTS women_safety_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE women_safety_db;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30),
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS emergency_contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  relationship VARCHAR(80),
  priority INT DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_contacts_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS emergency_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_id VARCHAR(36),
  user_id INT NOT NULL,
  latitude DOUBLE,
  longitude DOUBLE,
  alert_type VARCHAR(30) NOT NULL,
  mode VARCHAR(20) NOT NULL,
  delivery_status VARCHAR(40) DEFAULT 'provider_pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE INDEX idx_alert_client (client_id),
  INDEX idx_alert_user (user_id),
  INDEX idx_alert_created (created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notification_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alert_id INT NOT NULL,
  provider VARCHAR(60),
  recipient VARCHAR(30),
  status VARCHAR(40) NOT NULL,
  provider_message_id VARCHAR(120),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_log_alert (alert_id),
  FOREIGN KEY (alert_id) REFERENCES emergency_alerts(id) ON DELETE CASCADE
) ENGINE=InnoDB;
