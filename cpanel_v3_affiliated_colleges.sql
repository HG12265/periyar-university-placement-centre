-- ============================================================================
-- Periyar University Placement Portal - v3 Affiliated Colleges Migration (Fresh)
-- Run this if your cPanel DB does NOT have AffiliatedCollege table yet
-- ============================================================================

ALTER TABLE `User`
  MODIFY COLUMN `role` ENUM('STUDENT','COMPANY','UNIVERSITY_ADMIN','DEPARTMENT_COORDINATOR','AFFILIATED_COLLEGE') NOT NULL;

CREATE TABLE IF NOT EXISTS `AffiliatedCollege` (
  `id` VARCHAR(36) NOT NULL,
  `userId` VARCHAR(36) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `code` VARCHAR(60) NULL,
  `city` VARCHAR(120) NULL,
  `phone` VARCHAR(40) NULL,
  `totalStudents` INT NOT NULL DEFAULT 0,
  `placedStudents` INT NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `AffiliatedCollege_userId_key` (`userId`),
  CONSTRAINT `AffiliatedCollege_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
