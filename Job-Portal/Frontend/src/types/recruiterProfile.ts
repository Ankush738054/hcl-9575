// Defines recruiter profile request and response types matching backend DTOs.
export type RecruiterProfileRequest = {
  designation: string | null
}

export type RecruiterProfileResponse = {
  fullName: string
  email: string
  designation: string | null
  hasPhoto: boolean
  hasCover: boolean
}
