-- ============================================================================
-- Periyar University Placement Portal - v5 Placement Drives & Attendance
-- Run this script in cPanel -> phpMyAdmin -> SQL tab on your live database
-- ============================================================================

CREATE TABLE IF NOT EXISTS `PlacementDrive` (
  `id` VARCHAR(36) NOT NULL,
  `jobId` VARCHAR(36) NOT NULL,
  `companyId` VARCHAR(36) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `driveDate` DATETIME(3) NOT NULL,
  `venue` VARCHAR(255) NOT NULL,
  `notes` TEXT NULL,
  `status` ENUM('SCHEDULED','COMPLETED','CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `PlacementDrive_companyId_driveDate_idx` (`companyId`, `driveDate`),
  INDEX `PlacementDrive_jobId_idx` (`jobId`),
  INDEX `PlacementDrive_status_driveDate_idx` (`status`, `driveDate`),
  CONSTRAINT `PlacementDrive_jobId_fkey` FOREIGN KEY (`jobId`) REFERENCES `Job` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `PlacementDrive_companyId_fkey` FOREIGN KEY (`companyId`) REFERENCES `Company` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `DriveAttendance` (
  `id` VARCHAR(36) NOT NULL,
  `driveId` VARCHAR(36) NOT NULL,
  `studentId` VARCHAR(36) NOT NULL,
  `markedByUserId` VARCHAR(36) NULL,
  `attendedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `notes` VARCHAR(500) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `DriveAttendance_driveId_studentId_key` (`driveId`, `studentId`),
  INDEX `DriveAttendance_studentId_idx` (`studentId`),
  CONSTRAINT `DriveAttendance_driveId_fkey` FOREIGN KEY (`driveId`) REFERENCES `PlacementDrive` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `DriveAttendance_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
