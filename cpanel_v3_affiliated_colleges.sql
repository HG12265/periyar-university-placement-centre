-- ============================================================================
-- Periyar University Placement Portal - v3 Affiliated Colleges Migration
-- Run this script in cPanel -> phpMyAdmin -> SQL tab on your live database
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
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `AffiliatedCollege_userId_key` (`userId`),
  CONSTRAINT `AffiliatedCollege_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `AffiliatedCollegePlacement` (
  `id` VARCHAR(36) NOT NULL,
  `collegeId` VARCHAR(36) NOT NULL,
  `companyName` VARCHAR(191) NOT NULL,
  `companyEmail` VARCHAR(191) NOT NULL,
  `studentName` VARCHAR(191) NOT NULL,
  `department` VARCHAR(191) NOT NULL,
  `role` VARCHAR(191) NOT NULL,
  `passingYear` INT NOT NULL,
  `package` VARCHAR(100) NOT NULL,
  `workLocation` VARCHAR(255) NOT NULL,
  `studentPhone` VARCHAR(40) NOT NULL,
  `studentEmail` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `AffiliatedCollegePlacement_collegeId_passingYear_idx` (`collegeId`, `passingYear`),
  INDEX `AffiliatedCollegePlacement_passingYear_idx` (`passingYear`),
  CONSTRAINT `AffiliatedCollegePlacement_collegeId_fkey` FOREIGN KEY (`collegeId`) REFERENCES `AffiliatedCollege` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
