import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AuditLog,
  Employee,
  EmployeeQuery,
  EmployeeSummary,
  PagedResult,
  Payslip,
  SaveEmployeeRequest
} from '../models/api.models';
import { BaseResourceService } from './base-resource.service';

@Injectable({ providedIn: 'root' })
export class EmployeeService extends BaseResourceService<Employee, SaveEmployeeRequest> {
  constructor() {
    super(inject(HttpClient), 'employees');
  }

  getAll(query: EmployeeQuery): Observable<PagedResult<Employee>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize);

    if (query.search?.trim()) params = params.set('search', query.search.trim());
    if (query.department?.trim()) params = params.set('department', query.department.trim());
    if (query.status) params = params.set('status', query.status);
    if (query.minSalary !== null && query.minSalary !== undefined) params = params.set('minSalary', query.minSalary);
    if (query.maxSalary !== null && query.maxSalary !== undefined) params = params.set('maxSalary', query.maxSalary);
    if (query.sortBy) params = params.set('sortBy', query.sortBy);
    if (query.sortDir) params = params.set('sortDir', query.sortDir);

    return this.getPaged(params);
  }

  getDepartments(): Observable<string[]> {
    return this.http.get<string[]>(`${this.resourceUrl}/departments`);
  }

  getSummary(): Observable<EmployeeSummary> {
    return this.http.get<EmployeeSummary>(`${this.resourceUrl}/summary`);
  }

  getPayslip(employeeId: string, month: string): Observable<Payslip> {
    const params = new HttpParams().set('month', month);
    return this.http.get<Payslip>(`${this.resourceUrl}/${employeeId}/payslip`, { params });
  }

  getAuditLogs(employeeId: string): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(`${this.resourceUrl}/${employeeId}/audit-logs`);
  }
}
