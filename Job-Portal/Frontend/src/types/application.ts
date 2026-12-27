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
  aiConsent?: boolean
}

export type StatusUpdateRequest = {
  status: ApplicationStatus
  recruiterNote?: string
}

export type RankingState = 'IDLE' | 'RUNNING' | 'COMPLETED'

export type RankedApplicantItem = {
  applicationId: number
  resumeId: number
  candidateName: string
  candidateEmail: string
  status: ApplicationStatus
  score: number
  strengths: string
  missingSkills: string
  suggestions: string
  analyzedAt: string | null
}

export type UnrankedApplicantItem = {
  applicationId: number
  candidateName: string
  candidateEmail: string
  status: ApplicationStatus
  reason: string
}

export type JobRankingResponse = {
  jobId: number
  state: RankingState
  total: number
  done: number
  failed: number
  startedAt: string | null
  finishedAt: string | null
  ranked: RankedApplicantItem[]
  notRanked: UnrankedApplicantItem[]
}

export type RankingConfirmRequest = {
  topN: number
  rankingStartedAt: string
  dryRun: boolean
}

export type RankingActionItem = {
  applicationId: number
  candidateName: string
  candidateEmail: string
  score: number | null
  previousStatus: ApplicationStatus | null
  targetStatus: ApplicationStatus | null
  reason: string | null
}

export type RankingConfirmResponse = {
  jobId: number
  topN: number
  rankingStartedAt: string
  dryRun: boolean
  shortlisted: RankingActionItem[]
  rejected: RankingActionItem[]
  skipped: RankingActionItem[]
}
