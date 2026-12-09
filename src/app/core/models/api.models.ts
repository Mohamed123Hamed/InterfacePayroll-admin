export type EmployeeStatus = 'Active' | 'Inactive';
export type UserRole = 'HR' | 'Employee';

export interface Employee {
  id: string;
  code: string;
  fullName: string;
  email: string;
  jobTitle: string;
  department: string;
  hireDate: string; // YYYY-MM-DD
  baseMonthlySalary: number;
  transportAllowance: number;
  housingAllowance: number;
  otherDeductions: number;
  status: EmployeeStatus;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
}

export interface SaveEmployeeRequest {
  code?: string | null;
  fullName: string;
  email: string;
  jobTitle: string;
  department: string;
  hireDate: string;
  baseMonthlySalary: number;
  status: EmployeeStatus;
  transportAllowance: number;
  housingAllowance: number;
  otherDeductions: number;
}

export interface EmployeeQuery {
  page: number;
  pageSize: number;
  search?: string;
  department?: string;
  status?: EmployeeStatus | '';
  minSalary?: number | null;
  maxSalary?: number | null;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface EmployeeSummary {
  totalEmployees: number;
  activeEmployees: number;
  inactiveEmployees: number;
  departmentCount: number;
  totalMonthlyBasePayroll: number;
  averageBaseSalary: number;
}

export interface AuditLog {
  id: string;
  entityName: string;
  entityId: string;
  action: 'Created' | 'Updated' | 'Deleted' | 'RoleAssigned' | 'RoleRemoved' | 'Login' | string;
  performedBy: string;
  details: string;
  timestampUtc: string;
}

export interface AuditLogQuery {
  page: number;
  pageSize: number;
  entityName?: string;
  action?: string;
  search?: string;
}

export interface UserItem {
  id: string;
  fullName: string;
  email: string;
  role: string;
  employeeId?: string | null;
  createdAtUtc: string;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  role: string;
  employeeId?: string | null;
}

export interface UpdateUserRequest {
  fullName: string;
  email: string;
  role: string;
  newPassword?: string | null;
  employeeId?: string | null;
}

export interface RoleItem {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  createdAtUtc: string;
}

export interface SaveRoleRequest {
  name: string;
  description: string;
  permissions: string[];
}

export interface SystemSettings {
  id: string;
  companyName: string;
  autoGenerateEmployeeCode: boolean;
  employeeCodePrefix: string;
  employeeCodeNextNumber: number;
  employeeCodePadding: number;
  defaultCurrency: string;
  nextEmployeeCodePreview: string;
}

export interface UpdateSystemSettingsRequest {
  companyName: string;
  autoGenerateEmployeeCode: boolean;
  employeeCodePrefix: string;
  employeeCodeNextNumber: number;
  employeeCodePadding: number;
  defaultCurrency: string;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface TaxBracketBreakdown {
  minAmount: number;
  maxAmount: number | null;
  rate: number;
  taxableAmount: number;
  taxAmount: number;
}

export interface Payslip {
  employeeId: string;
  employeeName: string;
  department: string;
  jobTitle: string;
  month: string;
  baseSalary: number;
  transportAllowance: number;
  housingAllowance: number;
  totalAllowances: number;
  grossSalary: number;
  taxBreakdown: TaxBracketBreakdown[];
  incomeTax: number;
  socialInsuranceRate: number;
  socialInsuranceCap: number | null;
  socialInsurance: number;
  otherDeductions: number;
  totalDeductions: number;
  netSalary: number;
  roundingRule: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresInMinutes: number;
  email: string;
  fullName: string;
  role: UserRole;
  employeeId?: string | null;
}

export interface ProblemDetails {
  title?: string;
  detail?: string;
  status?: number;
  code?: string;
  errors?: Record<string, string[]>;
}

export interface ParsedApiError {
  title: string;
  detail: string;
  fieldErrors: string[];
  status?: number;
}
