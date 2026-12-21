// Defines application request and response types from the backend DTO records.
import type { ApplicationStatus } from './enums'

export type ApplicationRequest = {
  coverNote?: string
}

export type ApplicationResponse = {
  id: number
  jobId: number
  jobTitle: string
  companyName: string
  status: ApplicationStatus
  coverNote: string | null
  appliedAt: string
}
