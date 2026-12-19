// Defines the supported backend role, job, and application status values.
export type Role = 'CANDIDATE' | 'RECRUITER' | 'ADMIN'

export type JobType =
  | 'FULL_TIME'
  | 'PART_TIME'
  | 'INTERNSHIP'
  | 'CONTRACT'

export type JobStatus = 'OPEN' | 'CLOSED'

export type ApplicationStatus =
  | 'APPLIED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'INTERVIEW'
  | 'OFFERED'
  | 'HIRED'
  | 'REJECTED'
  | 'WITHDRAWN'
