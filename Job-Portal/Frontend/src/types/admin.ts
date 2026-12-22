// Defines admin statistics and user DTOs returned by the backend.
import type { Role } from './enums'

export type AdminStatsResponse = {
  totalUsers: number
  totalCandidatesUser: number
  totalRecruitersUser: number
  totalAdminsUser: number
  totalJobs: number
  totalOpenJobs: number
  totalClosedJobs: number
  totalApplications: number
}

export type AdminUserResponse = {
  id: number
  fullName: string
  email: string
  role: Role
  active: boolean
  createdAt: string
}

export type AdminUserSearchParams = {
  page: number
  size: number
  role?: Role
  active?: boolean
}
