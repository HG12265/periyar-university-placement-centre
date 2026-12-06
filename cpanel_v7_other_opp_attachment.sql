-- ============================================================================
-- Periyar University Placement Portal - v7 Other Opportunity PDF/Image Upload
-- Run this script in cPanel -> phpMyAdmin -> SQL tab if v6 table already exists
-- ============================================================================

ALTER TABLE `OtherOpportunity`
  ADD COLUMN `attachmentFileId` VARCHAR(36) NULL AFTER `description`,
  ADD COLUMN `attachmentName` VARCHAR(255) NULL AFTER `attachmentFileId`,
  ADD COLUMN `attachmentMime` VARCHAR(120) NULL AFTER `attachmentName`;
