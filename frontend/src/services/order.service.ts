import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../constants/api.constants';

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

@Injectable({
  providedIn: 'root'
})
export class OrderService {

  private apiUrl = `${API_CONFIG.baseUrl}/orders`;

  constructor(private http: HttpClient) {}

  createOrder(checkoutData: any, cartItems: any[]): Observable<any> {
    const payload = {
      firstName: checkoutData.firstName,
      lastName: checkoutData.lastName,
      shippingAddress: checkoutData.shippingAddress,
      email: checkoutData.email,
      city: checkoutData.city,
      phone: checkoutData.phone,
      orderNotes: checkoutData.orderNotes,
      deliveryMethod: checkoutData.deliveryMethod,
      items: cartItems.map(item => {
        const id = item.product?.id || item.productId || item.id;
        return {
          productId: id,
          id: id,
          quantity: item.quantity
        };
      })
    };

    return this.http.post<any>(`${this.apiUrl}/create`, payload);
  }

  getAllOrdersForAdmin(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/admin/all`);
  }

  updateOrderStatus(orderId: number, status: OrderStatus): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/admin/${orderId}/status?status=${status}`, {});
  }

  cancelOrder(orderId: number): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${orderId}/cancel`, {});
  }

  cancelOrderByAdmin(orderId: number): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/admin/${orderId}/cancel`, {});
  }

  getClientRiskAnalysis(userId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/admin/client-risk/${userId}`);
  }

 getClientRisksBatch(userIds: number[]): Observable<{ [key: number]: any }> {
    return this.http.post<{ [key: number]: any }>(`${this.apiUrl}/admin/client-risk/batch`, userIds);
  }

  getTopSellingProducts(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/admin/stats/top-products`);
  }

  getTopLoyalCustomers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/admin/stats/top-customers`);
  }

  getWeeklySales(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/admin/stats/weekly-sales`);
  }

  getMonthlySales(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/admin/stats/monthly-sales`);
  }
}
