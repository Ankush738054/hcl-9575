-- v2.3 migration for AI resume analysis and application AI consent.
-- Back up the database before running this script.
-- Run BEFORE starting the new backend.

CREATE TABLE IF NOT EXISTS resume_analyses (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    resume_id BIGINT NOT NULL,
    job_id BIGINT NULL,
    score INT NULL,
    strengths TEXT NULL,
    missing_skills TEXT NULL,
    suggestions TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_resume_analyses_resume_job_created (resume_id, job_id, created_at),
    KEY idx_resume_analyses_job_score (job_id, score),
    CONSTRAINT fk_resume_analyses_resume FOREIGN KEY (resume_id) REFERENCES resumes (id),
    CONSTRAINT fk_resume_analyses_job FOREIGN KEY (job_id) REFERENCES jobs (id),
    CONSTRAINT chk_resume_analyses_score CHECK (score IS NULL OR (score >= 0 AND score <= 100))
);

ALTER TABLE applications
    ADD COLUMN ai_consent BOOLEAN NOT NULL DEFAULT FALSE;
