import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult } from '../models/api.models';

/**
 * Generic base HTTP service for standard REST resources.
 */
export abstract class BaseResourceService<TEntity, TCreate, TUpdate = TCreate> {
  protected readonly resourceUrl: string;

  protected constructor(
    protected readonly http: HttpClient,
    endpoint: string
  ) {
    this.resourceUrl = `${environment.apiBaseUrl}/${endpoint}`;
  }

  getById(id: string): Observable<TEntity> {
    return this.http.get<TEntity>(`${this.resourceUrl}/${id}`);
  }

  create(payload: TCreate): Observable<TEntity> {
    return this.http.post<TEntity>(this.resourceUrl, payload);
  }

  update(id: string, payload: TUpdate): Observable<TEntity> {
    return this.http.put<TEntity>(`${this.resourceUrl}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.resourceUrl}/${id}`);
  }

  protected getPaged(params: HttpParams): Observable<PagedResult<TEntity>> {
    return this.http.get<PagedResult<TEntity>>(this.resourceUrl, { params });
  }
}
