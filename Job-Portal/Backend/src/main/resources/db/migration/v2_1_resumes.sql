-- v2.1 migration for existing MySQL databases.
-- Back up the database before running this script.
-- Run BEFORE starting the new backend.

CREATE TABLE IF NOT EXISTS resumes (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    candidate_id BIGINT NOT NULL,
    original_file_name VARCHAR(255) NOT NULL,
    stored_file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(255) NOT NULL,
    file_size BIGINT NOT NULL,
    uploaded_at DATETIME(6) NOT NULL,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id),
    UNIQUE KEY uk_resumes_stored_file_name (stored_file_name),
    CONSTRAINT fk_resumes_candidate FOREIGN KEY (candidate_id) REFERENCES users (id)
);

ALTER TABLE applications
    ADD COLUMN resume_id BIGINT NULL,
    ADD CONSTRAINT fk_applications_resume FOREIGN KEY (resume_id) REFERENCES resumes (id);
