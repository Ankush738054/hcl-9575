// Defines candidate profile request and response shapes from backend DTO records.
export type CandidateProfileRequest = {
  phone: string | null
  headline: string | null
  skills: string | null
  experienceYears: number | null
  education: string | null
  about: string | null
  location: string | null
  linkedinUrl: string | null
  githubUrl: string | null
  portfolioUrl: string | null
}

export type CandidateProfileResponse = CandidateProfileRequest & {
  id: number
  hasPhoto: boolean
  hasCover: boolean
}
