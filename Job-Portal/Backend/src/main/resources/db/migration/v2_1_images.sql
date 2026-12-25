-- v2.1 migration for existing MySQL databases (profile and company images).
-- Back up the database before running this script.
-- Run BEFORE starting the new backend.

ALTER TABLE users
    ADD COLUMN photo_file_name VARCHAR(255) NULL,
    ADD COLUMN cover_file_name VARCHAR(255) NULL;

ALTER TABLE companies
    ADD COLUMN logo_file_name VARCHAR(255) NULL,
    ADD COLUMN cover_file_name VARCHAR(255) NULL;
