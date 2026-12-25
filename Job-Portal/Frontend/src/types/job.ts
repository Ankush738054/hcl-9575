// Defines job search parameters and the backend JobResponse record shape.
import type { JobStatus, JobType } from './enums'

export type JobResponse = {
  id: number
  title: string
  description: string
  location: string
  jobType: JobType
  salaryMin: number | null
  salaryMax: number | null
  experienceRequired: number
  skillsRequired: string | null
  deadline: string | null
  status: JobStatus
  companyName: string
  companyId: number
  companyLogoUrl: string | null
  createdAt: string
}

export type JobSearchParams = {
  keyword?: string
  location?: string
  jobType?: JobType
  page?: number
  size?: number
  sort?: string
}

export type JobRequest = {
  title: string
  description: string
  location: string
  jobType: JobType
  salaryMin: number | null
  salaryMax: number | null
  experienceRequired: number
  skillsRequired: string | null
  deadline: string | null
}

export type RecruiterJobResponse = {
  job: JobResponse
  applicationCount: number
}
