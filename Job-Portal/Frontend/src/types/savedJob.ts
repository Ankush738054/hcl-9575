// Defines TypeScript types for saved job API responses.
import type { JobResponse } from './job'

export type SavedJobResponse = {
  job: JobResponse
  savedAt: string
}
