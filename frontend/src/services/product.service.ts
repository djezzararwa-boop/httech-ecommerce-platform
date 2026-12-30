import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../constants/api.constants';
export enum ProductType {
  HARDWARE = 'HARDWARE',
  SOFTWARE = 'SOFTWARE'
}

export interface Product {
  id?: number;
  name: string;
  description?: string;
  price: number;
  oldPrice?: number;
  stock?: number;
  sku: string;
  imageUrl?: string;
  brand?: string;
  categoryId: number;
  categoryName?: string;
  createdAt?: string;
  updatedAt?: string;
  type: ProductType;
  videoDemoUrl?: string;
  installVideoUrl?: string;
  trialDownloadUrl?: string;
  hasTrialVersion: boolean;
}

export type ProductAdminResponse = Product;
export type ProductRequest = Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'categoryName'>;

@Injectable({
  providedIn: 'root'
})
export class ProductService {

  private apiUrl = `${API_CONFIG.baseUrl}/products`;
  private adminApiUrl = `${API_CONFIG.baseUrl}/admin/products`;

  constructor(private http: HttpClient) {}


  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(this.apiUrl);
  }

  // ADMIN ENDPOINTS
  getAllProductsAdmin(): Observable<ProductAdminResponse[]> {
    return this.http.get<ProductAdminResponse[]>(this.adminApiUrl);
  }

  createProduct(request: ProductRequest): Observable<ProductAdminResponse> {
    return this.http.post<ProductAdminResponse>(this.adminApiUrl, request);
  }

  updateProduct(id: number, request: ProductRequest): Observable<ProductAdminResponse> {
    return this.http.put<ProductAdminResponse>(`${this.adminApiUrl}/${id}`, request);
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.adminApiUrl}/${id}`);
  }

  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }
}
