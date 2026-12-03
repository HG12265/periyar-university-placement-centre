-- ============================================================================
-- Periyar University Placement Portal - v4 Affiliated College Count-Only Update
-- Run this in phpMyAdmin ONLY if you already ran the earlier v3 SQL script
-- ============================================================================

ALTER TABLE `AffiliatedCollege`
  ADD COLUMN `totalStudents` INT NOT NULL DEFAULT 0 AFTER `phone`,
  ADD COLUMN `placedStudents` INT NOT NULL DEFAULT 0 AFTER `totalStudents`;

DROP TABLE IF EXISTS `AffiliatedCollegePlacement`;
