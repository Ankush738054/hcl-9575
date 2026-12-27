// Defines response types for recruiter dashboard statistics.
import type { ApplicationStatus } from './enums'

export type JobApplicationStat = {
  jobId: number
  jobTitle: string
  count: number
}

export type ApplicationStatusCount = {
  status: ApplicationStatus
  count: number
}

export type DailyApplicationCount = {
  date: string
  count: number
}

export type RecruiterStatsResponse = {
  totalJobs: number
  openJobs: number
  totalApplications: number
  shortlistedCount: number
  applicationsPerJob: JobApplicationStat[]
  applicationsByStatus: ApplicationStatusCount[]
  applicationsOverTime: DailyApplicationCount[]
}
