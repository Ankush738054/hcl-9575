import { useState } from 'react'
import { apiRequest } from '../api'

function localDateValue() {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

function localTimeValue() {
  return new Date().toTimeString().slice(0, 5)
}

function Attendance() {
  const [form, setForm] = useState({
    empId: '',
    attendanceDate: localDateValue(),
    inTime: localTimeValue(),
    outTime: '',
    comment: '',
  })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function markAttendance(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setIsSubmitting(true)

    try {
      const [year, month] = form.attendanceDate.split('-')
      const employeeId = Number(form.empId)
      const query = new URLSearchParams({ month, year })
      await apiRequest(
        `/v1/user/api/attendance/employee/${encodeURIComponent(employeeId)}/monthly?${query}`,
      )

      const response = await apiRequest('/v1/user/api/attendance/markattendance', {
        method: 'POST',
        body: {
          employee: { empId: employeeId },
          attendancedate: form.attendanceDate,
          inTime: `${form.attendanceDate}T${form.inTime}`,
          outTime: form.outTime ? `${form.attendanceDate}T${form.outTime}` : null,
          comment: form.comment.trim() || null,
        },
      })
      setMessage(typeof response === 'string' ? response : 'Attendance marked successfully.')
    } catch (requestError) {
      setError(requestError.message || 'Unable to mark attendance.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="panel form-panel">
      <div className="panel-heading form-panel-heading">
        <div>
          <h2>Attendance details</h2>
          <p>Employee ID is checked against the existing attendance service before the record is sent.</p>
        </div>
      </div>

      {error && <div className="form-message form-message-error" role="alert">{error}</div>}
      {message && <div className="form-message form-message-success" role="status">{message}</div>}

      <form className="hrms-form" onSubmit={markAttendance}>
        <div className="form-grid">
          <label className="form-field">
            <span>Employee ID</span>
            <input
              inputMode="numeric"
              min="1"
              name="empId"
              onChange={updateField}
              required
              type="number"
              value={form.empId}
            />
          </label>
          <label className="form-field">
            <span>Attendance date</span>
            <input name="attendanceDate" onChange={updateField} required type="date" value={form.attendanceDate} />
          </label>
          <label className="form-field">
            <span>Check-in time</span>
            <input name="inTime" onChange={updateField} required type="time" value={form.inTime} />
          </label>
          <label className="form-field">
            <span>Check-out time (optional)</span>
            <input name="outTime" onChange={updateField} type="time" value={form.outTime} />
          </label>
          <label className="form-field form-field-wide">
            <span>Comment (optional)</span>
            <input maxLength="250" name="comment" onChange={updateField} value={form.comment} />
          </label>
        </div>
        <p className="form-hint">Payroll uses the attendance totals recorded for the selected month. Avoid submitting duplicate records for the same employee and date.</p>
        <div className="form-actions">
          <button type="submit" className="button button-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving attendance…' : 'Mark attendance'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default Attendance
