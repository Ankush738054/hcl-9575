// Declares public pages, the shared layout, and role-protected route groups.
import { createBrowserRouter, Outlet } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import HomePage from '../pages/HomePage'
import JobsPage from '../pages/JobsPage'
import JobDetailsPage from '../pages/JobDetailsPage'
import CandidateApplicationsPage from '../pages/CandidateApplicationsPage'
import CandidateProfilePage from '../pages/CandidateProfilePage'
import RecruiterCompanyPage from '../pages/RecruiterCompanyPage'
import RecruiterJobFormPage from '../pages/RecruiterJobFormPage'
import RecruiterJobsPage from '../pages/RecruiterJobsPage'
import RecruiterApplicantsPage from '../pages/RecruiterApplicantsPage'
import AdminDashboardPage from '../pages/AdminDashboardPage'
import ShowcasePage from '../pages/ShowcasePage'
import LoginPage from '../pages/LoginPage'
import RegisterPage from '../pages/RegisterPage'
import {
  ForbiddenPage,
  NotFoundPage,
} from '../pages/PlaceholderPages'
import { AppLayout } from './AppLayout'
import { ProtectedRoute } from './ProtectedRoute'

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
            ],
          },
          {
            path: 'recruiter',
            element: <ProtectedRoute allowedRoles={['RECRUITER']} />,
            children: [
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
