import { useState } from 'react'
import Attendance from './Attendance'
import Payroll from './Payroll'
import Registration from './Registration'

const navigation = [
  { label: 'Add employee', icon: 'plus' },
  { label: 'Mark attendance', icon: 'clock' },
  { label: 'Generate payroll', icon: 'wallet' },
]

const icons = {
  plus: <><path d="M12 5v14M5 12h14" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.2 2" /></>,
  wallet: <><rect x="3" y="5" width="18" height="15" rx="2.5" /><path d="M3 9h18M16 14h2M6 5V4a1 1 0 0 1 1-1h11" /></>,
}

function Icon({ name, size = 19 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  )
}

function Dashboard() {
  const [activeView, setActiveView] = useState(navigation[0].label)
  const [newEmployeeId, setNewEmployeeId] = useState('')

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="PeopleNest home">
          <span className="brand-mark"><span /><span /><span /><span /></span>
          <span className="brand-name">peoplenest<span>.</span></span>
        </a>

        <div className="workspace-label">HR TOOLS</div>
        <nav className="sidebar-nav" aria-label="HR tools">
          {navigation.map((item) => (
            <button
              className={`nav-item${activeView === item.label ? ' nav-item-active' : ''}`}
              key={item.label}
              onClick={() => setActiveView(item.label)}
              type="button"
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="preview-card">
          <span className="preview-icon"><Icon name="wallet" size={18} /></span>
          <strong>Payroll workflow</strong>
          <p>Save an employee salary structure before calculating payroll.</p>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb"><span>HR tools</span><strong>{activeView}</strong></div>
          <div className="topbar-actions"><span className="data-badge"><span /> HRMS services</span></div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">PeopleNest HR</p>
              <h1>{activeView}</h1>
              <p className="page-subtitle">
                {activeView === 'Add employee'
                  ? 'Create an employee record using the existing HRMS service.'
                  : activeView === 'Mark attendance'
                    ? 'Record employee check-in and check-out with the existing attendance service.'
                    : 'Set up salary details and calculate payroll from recorded attendance.'}
              </p>
            </div>
          </div>

          {activeView === 'Add employee' ? (
            <Registration
              onEmployeeCreated={setNewEmployeeId}
              onContinuePayroll={() => setActiveView('Generate payroll')}
            />
          ) : (
            activeView === 'Mark attendance'
              ? <Attendance />
              : <Payroll defaultEmployeeId={newEmployeeId} />
          )}

          <footer className="page-footer">
            <span>PeopleNest HR</span>
            <span>Forms submit to the existing employee and payroll services.</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default Dashboard
