import { useState } from 'react'
import { apiRequest } from '../api'

function currentMonthValue() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function formatPayrollPeriod(month, year) {
  if (!month || !year) return 'Payroll period'
  return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' })
    .format(new Date(Number(year), Number(month) - 1, 1))
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0))
}

function amountToPaise(value, fieldName) {
  const amount = Number(value)
  if (value == null || value === '' || !Number.isFinite(amount) || amount < 0) {
    throw new Error(`Saved salary structure has an invalid ${fieldName} amount.`)
  }
  return Math.round(amount * 100)
}

function estimateNetSalary(structure, workingDays, presentDays) {
  const grossPaise = amountToPaise(structure.basicSalary, 'basic salary')
    + amountToPaise(structure.hra, 'HRA')
    + amountToPaise(structure.otherAllowance, 'other allowance')
  const pfPaise = amountToPaise(structure.pf, 'PF')
  const esiPaise = amountToPaise(structure.esi, 'ESI')
  const absentDays = workingDays - presentDays
  const perDayPaise = Math.floor((grossPaise / workingDays) + 0.5)
  const absentDeductionPaise = perDayPaise * absentDays

  return {
    gross: grossPaise / 100,
    absentDeduction: absentDeductionPaise / 100,
    pf: pfPaise / 100,
    esi: esiPaise / 100,
    net: (grossPaise - absentDeductionPaise - pfPaise - esiPaise) / 100,
  }
}

function Payroll({ defaultEmployeeId = '' }) {
  const [structure, setStructure] = useState({
    employeeId: defaultEmployeeId,
    basicSalary: '',
    hra: '0',
    otherAllowance: '0',
    pf: '0',
    esi: '0',
  })
  const [calculation, setCalculation] = useState({
    empId: defaultEmployeeId,
    period: currentMonthValue(),
    totalWorkingDays: '',
  })
  const [structureError, setStructureError] = useState('')
  const [structureMessage, setStructureMessage] = useState('')
  const [isSavingStructure, setIsSavingStructure] = useState(false)
  const [payrollError, setPayrollError] = useState('')
  const [payrollResult, setPayrollResult] = useState(null)
  const [isCalculating, setIsCalculating] = useState(false)

  function updateStructure(event) {
    const { name, value } = event.target
    setStructure((current) => ({ ...current, [name]: value }))
    if (name === 'employeeId') {
      setCalculation((current) => ({ ...current, empId: value }))
    }
  }

  function updateCalculation(event) {
    const { name, value } = event.target
    setCalculation((current) => ({ ...current, [name]: value }))
    if (name === 'empId') {
      setStructure((current) => ({ ...current, employeeId: value }))
    }
  }

  async function saveStructure(event) {
    event.preventDefault()
    setStructureError('')
    setStructureMessage('')
    setIsSavingStructure(true)

    try {
      await apiRequest('/api/payroll/structure', {
        method: 'POST',
        body: {
          employeeId: Number(structure.employeeId),
          basicSalary: Number(structure.basicSalary),
          hra: Number(structure.hra),
          otherAllowance: Number(structure.otherAllowance),
          pf: Number(structure.pf),
          esi: Number(structure.esi),
        },
      })
      setStructureMessage(`Salary structure saved for employee ${structure.employeeId}.`)
    } catch (requestError) {
      setStructureError(requestError.message || 'Unable to save the salary structure.')
    } finally {
      setIsSavingStructure(false)
    }
  }

  async function generatePayroll(event) {
    event.preventDefault()
    setPayrollError('')
    setPayrollResult(null)
    setIsCalculating(true)

    try {
      const [year, month] = calculation.period.split('-').map(Number)
      const workingDays = Number(calculation.totalWorkingDays)
      const attendance = await apiRequest(
        `/v1/user/api/attendance/employee/${encodeURIComponent(calculation.empId)}/monthly?month=${month}&year=${year}`,
      )
      const presentDays = Number(attendance.presentDays)
      if (!Number.isInteger(presentDays) || presentDays < 0) {
        throw new Error('The attendance service returned an invalid present-day total.')
      }
      if (presentDays > workingDays) {
        throw new Error(`Attendance reports ${presentDays} present days, more than the ${workingDays} working days entered.`)
      }

      const salaryStructure = await apiRequest(
        `/api/payroll/structure/${encodeURIComponent(calculation.empId)}`,
      )
      const estimate = estimateNetSalary(salaryStructure, workingDays, presentDays)
      if (estimate.net < 0) {
        const absentDays = workingDays - presentDays
        throw new Error(
          `Payroll was not submitted because net salary would be ${formatCurrency(estimate.net)}. `
          + `Attendance: ${presentDays}/${workingDays} present (${absentDays} absent). `
          + `Gross ${formatCurrency(estimate.gross)} − absence deduction ${formatCurrency(estimate.absentDeduction)} `
          + `− PF ${formatCurrency(estimate.pf)} − ESI ${formatCurrency(estimate.esi)}. `
          + 'Check attendance before retrying. If the saved salary structure is wrong, the current backend has no update endpoint to change it.',
        )
      }

      const params = new URLSearchParams({
        employeeId: calculation.empId,
        month: String(month),
        year: String(year),
        totalWorkingDays: calculation.totalWorkingDays,
        presentDays: String(presentDays),
      })
      const result = await apiRequest(`/api/payroll/calculate?${params}`, {
        method: 'POST',
      })
      setPayrollResult(result)
    } catch (requestError) {
      setPayrollError(requestError.message || 'Unable to generate payroll.')
    } finally {
      setIsCalculating(false)
    }
  }

  return (
    <div className="payroll-workflow">
      <section className="panel form-panel">
        <div className="panel-heading form-panel-heading">
          <div>
            <h2>Salary structure</h2>
            <p>Required before payroll can be calculated for an employee.</p>
          </div>
        </div>

        {structureError && <div className="form-message form-message-error" role="alert">{structureError}</div>}
        {structureMessage && <div className="form-message form-message-success" role="status">{structureMessage}</div>}

        <form className="hrms-form" onSubmit={saveStructure}>
          <div className="form-grid">
            <label className="form-field">
              <span>Employee ID</span>
              <input inputMode="numeric" min="1" name="employeeId" onChange={updateStructure} required type="number" value={structure.employeeId} />
            </label>
            <label className="form-field">
              <span>Basic salary (INR)</span>
              <input min="0.01" name="basicSalary" onChange={updateStructure} required step="0.01" type="number" value={structure.basicSalary} />
            </label>
            <label className="form-field">
              <span>HRA (INR)</span>
              <input min="0" name="hra" onChange={updateStructure} required step="0.01" type="number" value={structure.hra} />
            </label>
            <label className="form-field">
              <span>Other allowance (INR)</span>
              <input min="0" name="otherAllowance" onChange={updateStructure} required step="0.01" type="number" value={structure.otherAllowance} />
            </label>
            <label className="form-field">
              <span>PF (INR)</span>
              <input min="0" name="pf" onChange={updateStructure} required step="0.01" type="number" value={structure.pf} />
            </label>
            <label className="form-field">
              <span>ESI (INR)</span>
              <input min="0" name="esi" onChange={updateStructure} required step="0.01" type="number" value={structure.esi} />
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" className="button button-secondary" disabled={isSavingStructure}>
              {isSavingStructure ? 'Saving structure…' : 'Save salary structure'}
            </button>
          </div>
        </form>
      </section>

      <section className="panel form-panel">
        <div className="panel-heading form-panel-heading">
          <div>
            <h2>Generate payroll</h2>
            <p>Present days are fetched from the existing attendance service.</p>
          </div>
        </div>

        {payrollError && <div className="form-message form-message-error" role="alert">{payrollError}</div>}

        <form className="hrms-form" onSubmit={generatePayroll}>
          <div className="form-grid">
            <label className="form-field">
              <span>Employee ID</span>
              <input inputMode="numeric" min="1" name="empId" onChange={updateCalculation} required type="number" value={calculation.empId} />
            </label>
            <label className="form-field">
              <span>Payroll month</span>
              <input max={currentMonthValue()} name="period" onChange={updateCalculation} required type="month" value={calculation.period} />
            </label>
            <label className="form-field">
              <span>Total working days</span>
              <input max="31" min="1" name="totalWorkingDays" onChange={updateCalculation} required type="number" value={calculation.totalWorkingDays} />
            </label>
          </div>
          <p className="form-hint">The saved salary structure and actual present-day count are checked before submission. Payroll can be generated only once per employee per month.</p>
          <div className="form-actions">
            <button type="submit" className="button button-primary" disabled={isCalculating}>
              {isCalculating ? 'Calculating…' : 'Generate payroll'}
            </button>
          </div>
        </form>

        {payrollResult && (
          <section className="payroll-result payslip-print-area" role="status">
            <div className="payslip-topline">
              <div>
                <span className="payslip-kicker">PAYSLIP</span>
                <h3>{formatPayrollPeriod(payrollResult.month, payrollResult.year)}</h3>
                <p>Employee ID: {payrollResult.employeeId ?? calculation.empId}</p>
              </div>
              <button type="button" className="button button-secondary print-payslip" onClick={() => window.print()}>
                Print / Save PDF
              </button>
            </div>
            <div className="payslip-amount">
              <span>Net salary</span>
              <strong>{formatCurrency(payrollResult.netSalary)}</strong>
            </div>
            <div className="payroll-result-grid">
              <span>Present days<strong>{payrollResult.presentDays}</strong></span>
              <span>Absent days<strong>{payrollResult.absentDays}</strong></span>
              <span>Gross salary<strong>{formatCurrency(payrollResult.grossSalary)}</strong></span>
              <span>Absent deduction<strong>{formatCurrency(payrollResult.absentDeduction)}</strong></span>
              <span>PF<strong>{formatCurrency(payrollResult.pf)}</strong></span>
              <span>ESI<strong>{formatCurrency(payrollResult.esi)}</strong></span>
              <span>Total working days<strong>{payrollResult.totalWorkingDays}</strong></span>
              <span>Calculated<strong>{payrollResult.calculatedAt ? new Date(payrollResult.calculatedAt).toLocaleDateString() : '—'}</strong></span>
            </div>
          </section>
        )}
      </section>
    </div>
  )
}

export default Payroll
