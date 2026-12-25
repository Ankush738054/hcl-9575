// Defines company request and response types from backend DTO records.
export type CompanyRequest = {
  name: string
  description: string | null
  website: string | null
  location: string | null
}

export type CompanyResponse = CompanyRequest & {
  id: number
  logoUrl: string | null
  coverUrl: string | null
}
