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
│   ├── interceptors/  # authInterceptor (Bearer JWT + 401 handling), httpErrorInterceptor (global RFC 7807 toast notifications)
│   ├── models/        # Strongly-typed API & RFC 7807 ProblemDetails interfaces
│   └── services/      # BaseResourceService<T>, AuthService, EmployeeService, UsersService, RolesService, SettingsService, AuditLogService, ThemeService, ToastService
├── features/          # Lazy-loaded standalone route components
│   ├── auth/          # LoginComponent
│   ├── audit/         # AuditLogListComponent (system-wide audit trail with filters & pagination)
│   ├── employees/     # EmployeeList, EmployeeForm, EmployeeDetail (with reusable AuditTimeline)
│   ├── payroll/       # PayslipViewComponent (month picker, tax bracket breakdown, print)
│   ├── users/         # UserList, UserForm (dedicated page + quick role assignment + AuditTimeline)
│   ├── roles/         # RoleList (data grid), RoleForm (granular permissions + AuditTimeline)
│   └── settings/      # SystemSettingsComponent (auto/manual employee code numbering + AuditTimeline)
└── shared/            # NavbarComponent, PaginationComponent, ConfirmDialogComponent, AuditTimelineComponent, ErrorAlertComponent, FieldErrorComponent, ToastContainerComponent
```

- **Performance & Modern Angular 20:** Lazy-loaded feature routes, `ChangeDetectionStrategy.OnPush`, Angular Signals (`signal`, `computed`, `effect`, `viewChild`), debounced search, and server-side pagination/filtering/sorting.
- **Separation of Concerns & Generics:** Generic `BaseResourceService<T>` for REST resources, reusable `PaginationComponent` and `ConfirmDialogComponent` across all data grids, and zero business logic inside UI components.
- **Dark / Light Theme & Styling:** Bootstrap 5 + Bootstrap Icons customized via CSS custom properties (`src/styles.scss`) with persistent Dark/Light mode switching and print-optimized payslip layout.
