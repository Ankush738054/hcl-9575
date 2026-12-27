// Defines candidate and recruiter application DTO types from the backend.
import type { ApplicationStatus } from './enums'

export type ApplicationRequest = {
  coverNote?: string
  resumeId: number
  aiConsent?: boolean
}

export type ApplicationResponse = {
  id: number
  jobId: number
  jobTitle: string
  companyName: string
  status: ApplicationStatus
  coverNote: string | null
  appliedAt: string
  resumeId: number | null
  resumeFileName: string | null
}

export type RecruiterApplicantResponse = {
  applicationId: number
  candidateName: string
  candidateEmail: string
  status: ApplicationStatus
  coverNote: string | null
  recruiterNote: string | null
  appliedAt: string
  resumeId: number | null
  resumeFileName: string | null
  hasCandidatePhoto: boolean
}

export type StatusUpdateRequest = {
  status: ApplicationStatus
  recruiterNote?: string
}
