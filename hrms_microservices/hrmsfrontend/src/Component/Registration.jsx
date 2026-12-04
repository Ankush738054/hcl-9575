import { useState } from 'react'
import { apiRequest } from '../api'

const initialForm = {
  empId: '',
  empName: '',
  designation: '',
  stack: '',
  email: '',
  password: '',
}

function Registration({ onEmployeeCreated, onContinuePayroll }) {
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function sendData(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setIsSubmitting(true)

    try {
      const response = await apiRequest('/v1/user/api/addemp', {
        method: 'POST',
        body: { ...form, empId: Number(form.empId) },
      })
      setMessage(typeof response === 'string' ? response : 'Employee added successfully.')
      onEmployeeCreated?.(String(form.empId))
      setForm(initialForm)
    } catch (requestError) {
      setError(requestError.message || 'Unable to add this employee.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="panel form-panel">
      <div className="panel-heading form-panel-heading">
        <div>
          <h2>Employee details</h2>
          <p>These fields match the existing employee service.</p>
        </div>
      </div>

      {error && <div className="form-message form-message-error" role="alert">{error}</div>}
      {message && (
        <div className="form-message form-message-success" role="status">
          <span>{message}</span>
          {form.empId === '' && (
            <button type="button" className="text-button" onClick={onContinuePayroll}>
              Continue to payroll
            </button>
          )}
        </div>
      )}

      <form className="hrms-form" onSubmit={sendData}>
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
            <span>Full name</span>
            <input autoComplete="name" name="empName" onChange={updateField} required value={form.empName} />
          </label>
          <label className="form-field">
            <span>Designation</span>
            <input name="designation" onChange={updateField} required value={form.designation} />
          </label>
          <label className="form-field">
            <span>Stack</span>
            <input name="stack" onChange={updateField} required value={form.stack} />
          </label>
          <label className="form-field">
            <span>Email</span>
            <input autoComplete="email" name="email" onChange={updateField} required type="email" value={form.email} />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input autoComplete="new-password" name="password" onChange={updateField} required type="password" value={form.password} />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="button button-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving employee…' : 'Add employee'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default Registration
