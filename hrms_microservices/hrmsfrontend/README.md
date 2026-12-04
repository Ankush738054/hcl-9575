# PeopleNest HR frontend

The UI contains two workflows backed by the existing HRMS APIs:

- **Add employee** sends employee details to `POST /v1/user/api/addemp`.
- **Mark attendance** verifies the employee through the existing monthly-attendance lookup, then sends a check-in record to `POST /v1/user/api/attendance/markattendance`.
- **Generate payroll** saves a salary structure with `POST /api/payroll/structure`, then calls `POST /api/payroll/calculate-from-attendance`. Attendance days are fetched by the payroll service for the selected employee and month.
- A generated payroll result is shown as a payslip that can be printed or saved as PDF from the browser.

## Run locally

Start Eureka, the employee/attendance service, the payroll service, and the API gateway first. Then run the frontend:

```sh
npm install
npm run dev
```

Vite starts at `http://localhost:5173` by default. Its development proxy sends employee/attendance requests directly to port `8081` and payroll requests directly to port `8082`, avoiding stale Eureka addresses in local development. To build and preview:

```sh
npm run build
npm run preview
```

For deployments, configure a reverse proxy for both API paths or set `VITE_API_BASE_URL` to the API host. The gateway must have healthy Eureka registrations before using it.

Payroll generation requires an employee record, a saved salary structure, attendance records for the selected period, and the correct total working days. The frontend reads present days from the attendance service and sends them to the payroll service's existing calculation endpoint. The backend prevents generating payroll more than once for the same employee and month.
