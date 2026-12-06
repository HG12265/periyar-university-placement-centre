-- ============================================================================
-- Periyar University Placement Portal - v6 Other Job Opportunities (Admin -> Home)
-- Run this script in cPanel -> phpMyAdmin -> SQL tab on your live database
-- ============================================================================

CREATE TABLE IF NOT EXISTS `OtherOpportunity` (
  `id` VARCHAR(36) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `organization` VARCHAR(191) NOT NULL,
  `jobType` VARCHAR(80) NOT NULL DEFAULT 'Off-Campus',
  `location` VARCHAR(191) NULL,
  `salary` VARCHAR(120) NULL,
  `eligibility` VARCHAR(255) NULL,
  `applyLink` VARCHAR(500) NULL,
  `description` TEXT NULL,
  `attachmentFileId` VARCHAR(36) NULL,
  `attachmentName` VARCHAR(255) NULL,
  `attachmentMime` VARCHAR(120) NULL,
  `deadline` DATETIME(3) NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `OtherOpportunity_active_deadline_idx` (`active`, `deadline`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
