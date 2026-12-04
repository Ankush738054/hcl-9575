import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.min.css'
import { apiRequest } from '../api'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [empId, setEmpId] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function continueToWorkspace(event) {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const currentDate = new Date()
      const params = new URLSearchParams({
        month: String(currentDate.getMonth() + 1),
        year: String(currentDate.getFullYear()),
      })
      const attendance = await apiRequest(
        `/v1/user/api/attendance/employee/${encodeURIComponent(empId)}/monthly?${params}`,
      )

      sessionStorage.setItem('hrms.employeeId', String(attendance.empId))
      sessionStorage.setItem('hrms.employeeName', attendance.empName ?? '')
      sessionStorage.setItem('hrms.employeeDesignation', attendance.designation ?? '')
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.message || 'Could not load this employee from the HRMS service.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="container-fluid min-vh-100 bg-body-tertiary d-flex align-items-center justify-content-center py-5">
      <section className="card border-0 shadow-sm rounded-4 w-100" style={{ maxWidth: '440px' }}>
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <p className="text-primary fw-semibold mb-2">PeopleNest HR</p>
            <h1 className="h3 mb-2">Open your workspace</h1>
            <p className="text-secondary mb-0">Enter your employee ID to load your attendance and payroll records.</p>
          </div>

          {location.state?.message && (
            <div className="alert alert-success" role="status">{location.state.message}</div>
          )}
          {error && <div className="alert alert-danger" role="alert">{error}</div>}

          <form onSubmit={continueToWorkspace}>
            <div className="mb-3">
              <label htmlFor="empId" className="form-label">Employee ID</label>
              <input
                autoComplete="username"
                className="form-control"
                id="empId"
                inputMode="numeric"
                min="1"
                onChange={(event) => setEmpId(event.target.value)}
                placeholder="Enter your employee ID"
                required
                type="number"
                value={empId}
              />
            </div>
            <p className="small text-secondary">
              Your current backend provides employee-ID lookups but does not verify login credentials.
            </p>
            <button type="submit" className="btn btn-primary w-100 py-2" disabled={isLoading}>
              {isLoading ? 'Connecting…' : 'Continue'}
            </button>
          </form>

          <p className="text-secondary text-center small mt-4 mb-0">
            New to the system? <Link to="/register">Register an employee</Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default Login
