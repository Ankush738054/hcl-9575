-- v2.1 migration for existing MySQL databases (profile text fields).
-- Back up the database before running this script.
-- Run BEFORE starting the new backend.

ALTER TABLE candidate_profiles
    ADD COLUMN about VARCHAR(2000) NULL,
    ADD COLUMN location VARCHAR(255) NULL,
    ADD COLUMN linkedin_url VARCHAR(255) NULL,
    ADD COLUMN github_url VARCHAR(255) NULL,
    ADD COLUMN portfolio_url VARCHAR(255) NULL;

ALTER TABLE users
    ADD COLUMN designation VARCHAR(100) NULL;
