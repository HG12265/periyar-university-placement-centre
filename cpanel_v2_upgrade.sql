-- ============================================================================
-- PERIYAR UNIVERSITY PLACEMENT MANAGEMENT PORTAL - v2 FEATURE UPGRADE SQL
-- ============================================================================
-- Run this SQL in cPanel phpMyAdmin on your placement database:
-- (e.g. periyaruni_placement_centre)
--
-- Safely adds:
--   1. Job.openings (INT NOT NULL DEFAULT 0)
--   2. StudentBacklog table (Students Profile Backlogs / Arrears tracking)
--   3. Application Offer Letter upload & Student Offer Acceptance columns
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Add Number of Openings to Job table (defaults to 0, optional)
DROP PROCEDURE IF EXISTS AddJobOpeningsCol;
DELIMITER $$
CREATE PROCEDURE AddJobOpeningsCol()
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Job' AND COLUMN_NAME = 'openings') THEN
    ALTER TABLE `Job` ADD COLUMN `openings` INT NOT NULL DEFAULT 0 AFTER `jobType`;
  END IF;
END$$
DELIMITER ;
CALL AddJobOpeningsCol();
DROP PROCEDURE IF EXISTS AddJobOpeningsCol;

-- 2. Create StudentBacklog Table (Student-managed Backlogs / Arrears)
CREATE TABLE IF NOT EXISTS `StudentBacklog` (
  `id` VARCHAR(36) NOT NULL,
  `studentId` VARCHAR(36) NOT NULL,
  `subjectName` VARCHAR(191) NOT NULL,
  `subjectCode` VARCHAR(40) NULL,
  `semester` VARCHAR(40) NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  `remarks` VARCHAR(500) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `StudentBacklog_studentId_status_idx` (`studentId`, `status`),
  CONSTRAINT `StudentBacklog_studentId_fkey`
    FOREIGN KEY (`studentId`) REFERENCES `Student`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Add Offer Letter & Student Offer Acceptance columns to Application table
DROP PROCEDURE IF EXISTS AddApplicationOfferCols;
DELIMITER $$
CREATE PROCEDURE AddApplicationOfferCols()
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Application' AND COLUMN_NAME = 'offerLetterFileId') THEN
    ALTER TABLE `Application` ADD COLUMN `offerLetterFileId` VARCHAR(36) NULL AFTER `resumeFileId`;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Application' AND COLUMN_NAME = 'offerLetterName') THEN
    ALTER TABLE `Application` ADD COLUMN `offerLetterName` VARCHAR(255) NULL AFTER `offerLetterFileId`;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Application' AND COLUMN_NAME = 'offerLetterMime') THEN
    ALTER TABLE `Application` ADD COLUMN `offerLetterMime` VARCHAR(120) NULL AFTER `offerLetterName`;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Application' AND COLUMN_NAME = 'offerUploadedAt') THEN
    ALTER TABLE `Application` ADD COLUMN `offerUploadedAt` DATETIME(3) NULL AFTER `offerLetterMime`;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Application' AND COLUMN_NAME = 'offerStatus') THEN
    ALTER TABLE `Application` ADD COLUMN `offerStatus` ENUM('PENDING', 'ACCEPTED', 'DECLINED') NULL AFTER `offerUploadedAt`;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Application' AND COLUMN_NAME = 'offerRespondedAt') THEN
    ALTER TABLE `Application` ADD COLUMN `offerRespondedAt` DATETIME(3) NULL AFTER `offerStatus`;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Application' AND COLUMN_NAME = 'offerResponseNote') THEN
    ALTER TABLE `Application` ADD COLUMN `offerResponseNote` VARCHAR(500) NULL AFTER `offerRespondedAt`;
  END IF;
END$$
DELIMITER ;
CALL AddApplicationOfferCols();
DROP PROCEDURE IF EXISTS AddApplicationOfferCols;

-- Backfill existing SELECTED applications to PENDING offer status if null
UPDATE `Application` SET `offerStatus` = 'PENDING' WHERE `status` = 'SELECTED' AND `offerStatus` IS NULL;

SET FOREIGN_KEY_CHECKS = 1;
