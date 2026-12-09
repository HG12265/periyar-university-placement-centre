-- ============================================================================
-- Periyar University Placement Portal - v8 Gender & Signed Offer Letter PDF
-- Run this script in cPanel -> phpMyAdmin -> SQL tab on your live database
-- ============================================================================

ALTER TABLE `Student`
  ADD COLUMN `gender` VARCHAR(20) NULL AFTER `level`;

ALTER TABLE `Application`
  ADD COLUMN `signedOfferLetterFileId` VARCHAR(36) NULL AFTER `offerUploadedAt`,
  ADD COLUMN `signedOfferLetterName` VARCHAR(255) NULL AFTER `signedOfferLetterFileId`,
  ADD COLUMN `signedOfferLetterMime` VARCHAR(120) NULL AFTER `signedOfferLetterName`,
  ADD COLUMN `signedOfferUploadedAt` DATETIME(3) NULL AFTER `signedOfferLetterMime`;
