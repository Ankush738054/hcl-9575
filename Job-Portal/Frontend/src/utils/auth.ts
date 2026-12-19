// Maps each account role to its default post-login destination.
import type { Role } from '../types/enums'

const homePaths: Record<Role, string> = {
  CANDIDATE: '/jobs',
  RECRUITER: '/recruiter/jobs',
  ADMIN: '/admin',
}

export function getHomePathForRole(role: Role): string {
  return homePaths[role]
}
