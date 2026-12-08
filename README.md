# Interface — Employee Management & Payroll Dashboard (Angular 20)

Frontend client for the **Interface 2026 Full-Stack Code Assessment**, built with **Angular 20**, **TypeScript**, **Bootstrap 5**, and custom **SCSS**.

> **Backend Repository (.NET 10 Clean Architecture API):** https://github.com/Mohamed123Hamed/InterfacePayroll

## Quick Start

1. Make sure the backend API is running on `http://localhost:5000`.
2. Install dependencies and start the dev server (`http://localhost:4200`):
```bash
npm install
npm start
```

### Production Build
```bash
npm run build
```

## Demo Login Accounts
The login screen includes one-click demo buttons for both seeded roles:
- **HR Admin (Full Access):** `hr@interface.com` / `Hr@123456`
- **Employee (Own Payslip Only):** `sara.ahmed@interface.com` / `Emp@123456`

## Architecture & Key Decisions
```text
src/app/
├── core/
│   ├── guards/        # authGuard, hrGuard (role-based routing)
│   ├── interceptors/  # authInterceptor (Bearer JWT + 401 handling)
│   ├── models/        # Strongly-typed API & RFC 7807 ProblemDetails interfaces
│   └── services/      # AuthService (signals), EmployeeService, parseApiError()
├── features/
│   ├── auth/          # LoginComponent
│   ├── employees/     # EmployeeListComponent (pagination, search, filters, delete modal)
│   │                  # EmployeeFormComponent (create/edit with reactive validation)
│   └── payroll/       # PayslipViewComponent (month picker, tax bracket breakdown, print)
└── shared/            # NavbarComponent, ErrorAlertComponent
```

- **Separation of Concerns:** UI components stay thin; all HTTP calls, JWT session state, and RFC 7807 error parsing live in `core/services`.
- **Dual Validation:** Reactive forms validate all rules client-side (including custom `notFutureDateValidator`) while `ErrorAlertComponent` clearly displays server-side RFC 7807 validation and domain errors.
- **Styling Justification:** Bootstrap 5 + Bootstrap Icons provide accessible, responsive grid, table, modal, and form-validation primitives, customized with hand-written SCSS in `src/styles.scss` (including print styles for payslips).
