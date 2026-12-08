import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuditLog,
  Employee,
  EmployeeQuery,
  EmployeeSummary,
  PagedResult,
  Payslip,
  SaveEmployeeRequest
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/employees`;

  getAll(query: EmployeeQuery): Observable<PagedResult<Employee>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize);

    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }
    if (query.department?.trim()) {
      params = params.set('department', query.department.trim());
    }
    if (query.status) {
      params = params.set('status', query.status);
    }
    if (query.minSalary !== null && query.minSalary !== undefined) {
      params = params.set('minSalary', query.minSalary);
    }
    if (query.maxSalary !== null && query.maxSalary !== undefined) {
      params = params.set('maxSalary', query.maxSalary);
    }
    if (query.sortBy) {
      params = params.set('sortBy', query.sortBy);
    }
    if (query.sortDir) {
      params = params.set('sortDir', query.sortDir);
    }

    return this.http.get<PagedResult<Employee>>(this.baseUrl, { params });
  }

  getDepartments(): Observable<string[]> {
    return this.http.get<string[]>(`${this.baseUrl}/departments`);
  }

  getSummary(): Observable<EmployeeSummary> {
    return this.http.get<EmployeeSummary>(`${this.baseUrl}/summary`);
  }

  getById(id: string): Observable<Employee> {
    return this.http.get<Employee>(`${this.baseUrl}/${id}`);
  }

  create(request: SaveEmployeeRequest): Observable<Employee> {
    return this.http.post<Employee>(this.baseUrl, request);
  }

  update(id: string, request: SaveEmployeeRequest): Observable<Employee> {
    return this.http.put<Employee>(`${this.baseUrl}/${id}`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getPayslip(employeeId: string, month: string): Observable<Payslip> {
    const params = new HttpParams().set('month', month);
    return this.http.get<Payslip>(`${this.baseUrl}/${employeeId}/payslip`, { params });
  }

  getAuditLogs(employeeId: string): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(`${this.baseUrl}/${employeeId}/audit-logs`);
  }
}
