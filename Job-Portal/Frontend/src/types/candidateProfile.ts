// Defines candidate profile request and response shapes from backend DTO records.
export type CandidateProfileRequest = {
  phone: string | null
  headline: string | null
  skills: string | null
  experienceYears: number | null
  education: string | null
}

export type CandidateProfileResponse = CandidateProfileRequest & {
  id: number
}
