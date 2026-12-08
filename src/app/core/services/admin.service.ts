import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CreateUserRequest, PagedResult, RoleItem, SaveRoleRequest, UserItem } from '../models/api.models';
import { BaseResourceService } from './base-resource.service';

@Injectable({ providedIn: 'root' })
export class UsersService extends BaseResourceService<UserItem, CreateUserRequest> {
  constructor() {
    super(inject(HttpClient), 'users');
  }

  getAll(page: number, pageSize: number, search?: string, role?: string): Observable<PagedResult<UserItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search?.trim()) params = params.set('search', search.trim());
    if (role?.trim()) params = params.set('role', role.trim());
    return this.getPaged(params);
  }
}

@Injectable({ providedIn: 'root' })
export class RolesService extends BaseResourceService<RoleItem, SaveRoleRequest> {
  constructor() {
    super(inject(HttpClient), 'roles');
  }

  getAll(): Observable<RoleItem[]> {
    return this.http.get<RoleItem[]>(this.resourceUrl);
  }

  getAvailablePermissions(): Observable<string[]> {
    return this.http.get<string[]>(`${this.resourceUrl}/permissions`);
  }
}
