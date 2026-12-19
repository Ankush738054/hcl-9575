// Provides minimal named page placeholders inside the shared page container.
import { PageContainer } from '../components/layout/PageContainer'

type PlaceholderPageProps = {
  title: string
}

function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <PageContainer className="py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-text">
        {title}
      </h1>
    </PageContainer>
  )
}

export function HomePage() {
  return <PlaceholderPage title="Home" />
}

export function JobsPage() {
  return <PlaceholderPage title="Jobs" />
}

export function JobDetailsPage() {
  return <PlaceholderPage title="Job Details" />
}

export function LoginPage() {
  return <PlaceholderPage title="Login" />
}

export function RegisterPage() {
  return <PlaceholderPage title="Register" />
}

export function ForbiddenPage() {
  return <PlaceholderPage title="Forbidden" />
}

export function CandidateProfilePage() {
  return <PlaceholderPage title="Candidate Profile" />
}

export function CandidateApplicationsPage() {
  return <PlaceholderPage title="Candidate Applications" />
}

export function RecruiterCompanyPage() {
  return <PlaceholderPage title="Company" />
}

export function RecruiterJobsPage() {
  return <PlaceholderPage title="My Jobs" />
}

export function RecruiterJobCreatePage() {
  return <PlaceholderPage title="Post a Job" />
}

export function RecruiterJobEditPage() {
  return <PlaceholderPage title="Edit Job" />
}

export function RecruiterApplicantsPage() {
  return <PlaceholderPage title="Applicants" />
}

export function AdminDashboardPage() {
  return <PlaceholderPage title="Admin Dashboard" />
}

export function NotFoundPage() {
  return <PlaceholderPage title="Page Not Found" />
}
