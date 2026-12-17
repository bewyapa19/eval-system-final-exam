-- ระบบประเมินบุคลากร (Personnel Evaluation System) — MySQL 8.x / MariaDB 10.6+
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS eval_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE eval_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS evaluation_result_logs, attachments, evaluation_results, assignments,
  indicator_evidence, evidence_types, indicators, evaluation_topics, evaluation_periods,
  users, departments;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name_th VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name_th VARCHAR(255) NOT NULL,
  role ENUM('admin','evaluator','evaluatee') NOT NULL DEFAULT 'evaluatee',
  status ENUM('active','disabled') NOT NULL DEFAULT 'active',
  department_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_dept FOREIGN KEY (department_id) REFERENCES departments(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  KEY idx_users_role (role)
) ENGINE=InnoDB;

CREATE TABLE evaluation_periods (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name_th VARCHAR(255) NOT NULL,
  buddhist_year INT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('active','closed') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_period_dates CHECK (end_date >= start_date)
) ENGINE=InnoDB;

CREATE TABLE evaluation_topics (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,          -- A5-1 .. A5-4
  title_th VARCHAR(255) NOT NULL,
  description TEXT NULL,
  weight DECIMAL(6,2) NOT NULL DEFAULT 0,    -- 15 / 21 / 15 / 9  (รวม 60)
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE indicators (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  topic_id BIGINT UNSIGNED NOT NULL,
  code VARCHAR(40) NOT NULL UNIQUE,
  name_th VARCHAR(255) NOT NULL,
  description TEXT NULL,
  type ENUM('score_1_4','yes_no') NOT NULL DEFAULT 'score_1_4',
  weight DECIMAL(6,2) NOT NULL DEFAULT 1.00,
  min_score TINYINT NOT NULL DEFAULT 1,
  max_score TINYINT NOT NULL DEFAULT 4,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ind_topic FOREIGN KEY (topic_id) REFERENCES evaluation_topics(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE evidence_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name_th VARCHAR(255) NOT NULL,
  description TEXT NULL
) ENGINE=InnoDB;

CREATE TABLE indicator_evidence (
  indicator_id BIGINT UNSIGNED NOT NULL,
  evidence_type_id INT NOT NULL,
  PRIMARY KEY (indicator_id, evidence_type_id),
  CONSTRAINT fk_ie_ind FOREIGN KEY (indicator_id) REFERENCES indicators(id) ON DELETE CASCADE,
  CONSTRAINT fk_ie_ev FOREIGN KEY (evidence_type_id) REFERENCES evidence_types(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE assignments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  period_id BIGINT UNSIGNED NOT NULL,
  evaluator_id BIGINT UNSIGNED NOT NULL,
  evaluatee_id BIGINT UNSIGNED NOT NULL,
  dept_id INT NULL,
  status ENUM('active','cancelled') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_asg_period FOREIGN KEY (period_id) REFERENCES evaluation_periods(id) ON DELETE CASCADE,
  CONSTRAINT fk_asg_evalr FOREIGN KEY (evaluator_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_asg_evale FOREIGN KEY (evaluatee_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_asg_dept FOREIGN KEY (dept_id) REFERENCES departments(id) ON DELETE SET NULL,
  CONSTRAINT uniq_asg UNIQUE (period_id, evaluator_id, evaluatee_id)
) ENGINE=InnoDB AUTO_INCREMENT=10;

CREATE TABLE evaluation_results (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assignment_id BIGINT UNSIGNED NOT NULL,
  period_id BIGINT UNSIGNED NOT NULL,
  evaluator_id BIGINT UNSIGNED NOT NULL,
  evaluatee_id BIGINT UNSIGNED NOT NULL,
  indicator_id BIGINT UNSIGNED NOT NULL,
  score DECIMAL(4,2) NULL,
  value_yes_no TINYINT(1) NULL,
  notes TEXT NULL,
  status ENUM('draft','submitted','locked') NOT NULL DEFAULT 'draft',
  submitted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_res_asg FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
  CONSTRAINT fk_res_period FOREIGN KEY (period_id) REFERENCES evaluation_periods(id) ON DELETE CASCADE,
  CONSTRAINT fk_res_evalr FOREIGN KEY (evaluator_id) REFERENCES users(id),
  CONSTRAINT fk_res_evale FOREIGN KEY (evaluatee_id) REFERENCES users(id),
  CONSTRAINT fk_res_ind FOREIGN KEY (indicator_id) REFERENCES indicators(id),
  CONSTRAINT uniq_res UNIQUE (assignment_id, indicator_id),
  KEY idx_res_evale (evaluatee_id, period_id)
) ENGINE=InnoDB AUTO_INCREMENT=101;

-- หลักฐาน: ผูกกับ (ผู้ถูกประเมิน, รอบ, ตัวชี้วัด) และ result_id เมื่อมีผลแล้ว
CREATE TABLE attachments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  result_id BIGINT UNSIGNED NULL,
  period_id BIGINT UNSIGNED NOT NULL,
  evaluatee_id BIGINT UNSIGNED NOT NULL,
  indicator_id BIGINT UNSIGNED NOT NULL,
  evidence_type_id INT NULL,
  uploaded_by BIGINT UNSIGNED NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes INT UNSIGNED NOT NULL,
  storage_path VARCHAR(1024) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_att_res FOREIGN KEY (result_id) REFERENCES evaluation_results(id) ON DELETE SET NULL,
  CONSTRAINT fk_att_period FOREIGN KEY (period_id) REFERENCES evaluation_periods(id) ON DELETE CASCADE,
  CONSTRAINT fk_att_evale FOREIGN KEY (evaluatee_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_att_ind FOREIGN KEY (indicator_id) REFERENCES indicators(id) ON DELETE CASCADE,
  CONSTRAINT fk_att_evtype FOREIGN KEY (evidence_type_id) REFERENCES evidence_types(id) ON DELETE SET NULL,
  KEY idx_att_lookup (evaluatee_id, period_id, indicator_id)
) ENGINE=InnoDB;

-- ประวัติการแก้ไขผล (History/Audit)
CREATE TABLE evaluation_result_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  result_id BIGINT UNSIGNED NOT NULL,
  actor_id BIGINT UNSIGNED NOT NULL,
  action ENUM('create','update','submit','lock','unlock') NOT NULL,
  score DECIMAL(4,2) NULL,
  value_yes_no TINYINT(1) NULL,
  status VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_log_res FOREIGN KEY (result_id) REFERENCES evaluation_results(id) ON DELETE CASCADE,
  KEY idx_log_actor (actor_id)
) ENGINE=InnoDB;
