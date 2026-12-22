// Searches backend job listings and omits blank or undefined query parameters.
import client from './client'
import type { Page } from '../types/api'
import type { JobRequest, JobResponse, JobSearchParams } from '../types/job'

export async function searchJobs(
  params: JobSearchParams = {},
  signal?: AbortSignal,
): Promise<Page<JobResponse>> {
  const query: JobSearchParams = {}
  const keyword = params.keyword?.trim()
  const location = params.location?.trim()
  const sort = params.sort?.trim()

  if (keyword) query.keyword = keyword
  if (location) query.location = location
  if (params.jobType) query.jobType = params.jobType
  if (params.page !== undefined) query.page = params.page
  if (params.size !== undefined) query.size = params.size
  if (sort) query.sort = sort

  const response = await client.get<Page<JobResponse>>('/jobs', {
    ...(Object.keys(query).length > 0 ? { params: query } : {}),
    ...(signal ? { signal } : {}),
  })

  return response.data
}

export async function getJobById(
  id: number,
  signal?: AbortSignal,
): Promise<JobResponse> {
  const response = await client.get<JobResponse>(`/jobs/${id}`, {
    ...(signal ? { signal } : {}),
  })

  return response.data
}

export async function createJob(job: JobRequest): Promise<JobResponse> {
  const response = await client.post<JobResponse>('/jobs', job)

  return response.data
}

export async function updateJob(
  id: number,
  job: JobRequest,
): Promise<JobResponse> {
  const response = await client.put<JobResponse>(`/jobs/${id}`, job)

  return response.data
}
