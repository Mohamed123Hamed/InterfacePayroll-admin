import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuditLog, AuditLogQuery, PagedResult } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class AuditLogService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/audit-logs`;

  getAll(query: AuditLogQuery): Observable<PagedResult<AuditLog>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize);

    if (query.entityName) params = params.set('entityName', query.entityName);
    if (query.action) params = params.set('action', query.action);
    if (query.search?.trim()) params = params.set('search', query.search.trim());

    return this.http.get<PagedResult<AuditLog>>(this.baseUrl, { params });
  }

  getByEntity(entityName: string, entityId: string): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(`${this.baseUrl}/${encodeURIComponent(entityName)}/${entityId}`);
  }
}
