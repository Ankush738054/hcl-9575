// Declares public pages, the shared layout, and role-protected route groups.
import { lazy } from 'react'
import { createBrowserRouter, Outlet } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import { AppLayout } from './AppLayout'
import { ProtectedRoute } from './ProtectedRoute'

const HomePage = lazy(() => import('../pages/HomePage'))
const JobsPage = lazy(() => import('../pages/JobsPage'))
const JobDetailsPage = lazy(() => import('../pages/JobDetailsPage'))
const CandidateApplicationsPage = lazy(
  () => import('../pages/CandidateApplicationsPage'),
)
const SavedJobsPage = lazy(() => import('../pages/SavedJobsPage'))
const CandidateProfilePage = lazy(() => import('../pages/CandidateProfilePage'))
const RecruiterCompanyPage = lazy(() => import('../pages/RecruiterCompanyPage'))
const RecruiterDashboardPage = lazy(
  () => import('../pages/RecruiterDashboardPage'),
)
const RecruiterJobFormPage = lazy(() => import('../pages/RecruiterJobFormPage'))
const RecruiterJobsPage = lazy(() => import('../pages/RecruiterJobsPage'))
const RecruiterApplicantsPage = lazy(
  () => import('../pages/RecruiterApplicantsPage'),
)
const AdminDashboardPage = lazy(() => import('../pages/AdminDashboardPage'))
const ShowcasePage = lazy(() => import('../pages/ShowcasePage'))
const LoginPage = lazy(() => import('../pages/LoginPage'))
const RegisterPage = lazy(() => import('../pages/RegisterPage'))
const VerifyEmailPage = lazy(() => import('../pages/VerifyEmailPage'))
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'))
const ForbiddenPage = lazy(() =>
  import('../pages/PlaceholderPages').then(({ ForbiddenPage }) => ({
    default: ForbiddenPage,
  })),
)
const NotFoundPage = lazy(() =>
  import('../pages/PlaceholderPages').then(({ NotFoundPage }) => ({
    default: NotFoundPage,
  })),
)

export const router = createBrowserRouter([
  {
    element: (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'jobs', element: <JobsPage /> },
          { path: 'jobs/:id', element: <JobDetailsPage /> },
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          { path: 'verify-email', element: <VerifyEmailPage /> },
          { path: 'forgot-password', element: <ForgotPasswordPage /> },
          { path: 'reset-password', element: <ResetPasswordPage /> },
          { path: 'forbidden', element: <ForbiddenPage /> },
          { path: 'showcase', element: <ShowcasePage /> },
          {
            path: 'candidate',
            element: <ProtectedRoute allowedRoles={['CANDIDATE']} />,
            children: [
              { path: 'profile', element: <CandidateProfilePage /> },
              {
                path: 'applications',
                element: <CandidateApplicationsPage />,
              },
              {
                path: 'saved-jobs',
                element: <SavedJobsPage />,
              },
            ],
          },
          {
            path: 'recruiter',
            element: <ProtectedRoute allowedRoles={['RECRUITER']} />,
            children: [
              { path: 'dashboard', element: <RecruiterDashboardPage /> },
              { path: 'company', element: <RecruiterCompanyPage /> },
              { path: 'jobs', element: <RecruiterJobsPage /> },
              { path: 'jobs/new', element: <RecruiterJobFormPage /> },
              { path: 'jobs/:id/edit', element: <RecruiterJobFormPage /> },
              {
                path: 'jobs/:id/applicants',
                element: <RecruiterApplicantsPage />,
              },
            ],
          },
          {
            path: 'admin',
            element: <ProtectedRoute allowedRoles={['ADMIN']} />,
            children: [{ index: true, element: <AdminDashboardPage /> }],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
