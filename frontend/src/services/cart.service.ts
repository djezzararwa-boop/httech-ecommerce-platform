import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { HttpClient } from '@angular/common/http';
import {API_CONFIG} from '../constants/api.constants';

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  totalPrice: number;
  type?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private cartItemsSubject = new BehaviorSubject<CartItem[]>([]);
  public cartItems$ = this.cartItemsSubject.asObservable();
  private baseUrl = `${API_CONFIG.baseUrl}/cart`;


  constructor(private http: HttpClient, private authService: AuthService) {
    this.authService.isLoggedIn().subscribe(() => {
      this.loadCart();
    });
    this.loadCart();
  }

  loadCart(): void {
    if (this.authService.isAuthenticated()) {
      this.http.get<any[]>(this.baseUrl).subscribe({
        next: (items) => {
          const mapped = items.map(i => ({
            productId: i.productId,
            name: i.productName,
            price: i.unitPrice,
            quantity: i.quantity,
            imageUrl: i.imageUrl,
            totalPrice: i.unitPrice * i.quantity,
            type: i.productType
          }));
          this.cartItemsSubject.next(mapped);
        },
        error: err => console.error('Erreur chargement panier BDD', err)
      });
    } else {
      const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      this.cartItemsSubject.next(guestCart);
    }
  }

  getCartItems(): Observable<CartItem[]> {
    return this.cartItems$;
  }

  getCartCount(): Observable<number> {
    return this.cartItems$.pipe(
      map(items => items.reduce((sum, i) => sum + i.quantity, 0))
    );
  }

  getCartTotal(): Observable<number> {
    return this.cartItems$.pipe(
      map(items => items.reduce((sum, i) => sum + i.totalPrice, 0))
    );
  }

  addToCart(product: any, quantity: number = 1): Observable<any> {
    const isSoftware = product.type === 'SOFTWARE';

    if (this.authService.isAuthenticated()) {
      const existing = this.cartItemsSubject.getValue().find(i => i.productId === product.id);
      if (existing && isSoftware) {
      return throwError(() => new Error('Logiciel déjà présent'));
      }
      return this.http.post(`${this.baseUrl}/add`, { productId: product.id, quantity }).pipe(
        tap(() => this.loadCart())
      );
    } else {
      const cart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const existingItem = cart.find((i: any) => i.productId === product.id);

      if (existingItem && isSoftware) {
       return throwError(() => new Error('Logiciel déjà présent'));
      }

      if (existingItem) {
        existingItem.quantity += quantity;
        existingItem.totalPrice = existingItem.price * existingItem.quantity;
      } else {
        cart.push({
          productId: product.id,
          name: product.name,
          price: product.price,
          imageUrl: product.imageUrl,
          quantity: quantity,
          type: product.type,
          totalPrice: product.price * quantity
        });
      }
      localStorage.setItem('guestCart', JSON.stringify(cart));
      this.loadCart();
      return of(null);
    }
  }

  updateCartQuantity(productId: number, quantity: number): void {
    if (this.authService.isAuthenticated()) {
      this.http.post(`${this.baseUrl}/update`, { productId, quantity })
        .subscribe(() => this.loadCart());
    } else {
      const cart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const item = cart.find((i: any) => i.productId === productId);

      if (item) {
        if (item.type === 'SOFTWARE') return;
        item.quantity = quantity;
        item.totalPrice = item.price * quantity;
        localStorage.setItem('guestCart', JSON.stringify(cart));
        this.cartItemsSubject.next(cart);
      }
    }
  }

  removeFromCart(productId: number): void {
    if (this.authService.isAuthenticated()) {
      this.http.post(`${this.baseUrl}/remove/${productId}`, {}).subscribe(() => this.loadCart());
    } else {
      let cart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      cart = cart.filter((i: any) => i.productId !== productId);
      localStorage.setItem('guestCart', JSON.stringify(cart));
      this.loadCart();
    }
  }

  clearCart(): void {
    if (this.authService.isAuthenticated()) {
      this.http.delete(`${this.baseUrl}/clear`).subscribe(() => this.loadCart());
    } else {
      localStorage.removeItem('guestCart');
      this.loadCart();
    }
  }
}
