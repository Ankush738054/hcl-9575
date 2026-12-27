// Defines candidate resume DTO types matching the backend API.
export type ResumeResponse = {
  id: number
  originalFileName: string
  fileSize: number
  uploadedAt: string
}

export type ResumeAnalysisRequest = {
  consent: boolean
  jobId?: number
  jobDescription?: string
}

export type ResumeAnalysisResponse = {
  id: number | null
  resumeId: number
  jobId: number | null
  score: number
  strengths: string
  missingSkills: string
  suggestions: string
  createdAt: string
}
