import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../constants/api.constants';

export interface Category {
  id?: number;
  name: string;
  description?: string;
  imageUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CategoryService {

  private adminApiUrl = `${API_CONFIG.baseUrl}/admin/categories`;
  private publicApiUrl = `${API_CONFIG.baseUrl}/categories`;

  constructor(private http: HttpClient) {}

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(this.publicApiUrl);
  }

  getCategoryById(id: number): Observable<Category> {
    return this.http.get<Category>(`${this.publicApiUrl}/${id}`);
  }

  getAllCategoriesAdmin(): Observable<Category[]> {
    return this.http.get<Category[]>(this.adminApiUrl);
  }

  createCategory(category: Category): Observable<Category> {
    return this.http.post<Category>(this.adminApiUrl, category);
  }

  updateCategory(id: number, category: Category): Observable<Category> {
    return this.http.put<Category>(`${this.adminApiUrl}/${id}`, category);
  }

  updateCategoryPartial(id: number, category: Partial<Category>): Observable<Category> {
    return this.http.patch<Category>(`${this.adminApiUrl}/${id}`, category);
  }

  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`${this.adminApiUrl}/${id}`);
  }

  getProductsByCategory(categoryId: number): Observable<any[]> {
    return this.http.get<any[]>(`${API_CONFIG.baseUrl}/products/categories/${categoryId}`);
  }

  uploadImage(file: File): Observable<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ imageUrl: string }>(`${this.adminApiUrl}/upload`, formData);
  }
}
