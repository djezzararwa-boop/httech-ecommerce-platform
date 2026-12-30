import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { API_CONFIG } from '../constants/api.constants';

@Injectable({
  providedIn: 'root'
})
export class ConfigService {

  private apiUrl = `${API_CONFIG.baseUrl}/admin/configurations`;
  private memberDiscountSubject = new BehaviorSubject<number>(0);
  public memberDiscount$ = this.memberDiscountSubject.asObservable();

  private discountEndDateSubject = new BehaviorSubject<string | null>(null);
  public discountEndDate$ = this.discountEndDateSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadConfiguration();
  }

  loadConfiguration(): Observable<any> {
    const obs = this.http.get<any>(this.apiUrl);
    obs.subscribe({
      next: (config) => {
        if (config) {
          if (config.memberDiscount !== undefined && config.memberDiscount !== null) {
            this.memberDiscountSubject.next(config.memberDiscount);
          }
          if (config.discountEndDate !== undefined) {
            this.discountEndDateSubject.next(config.discountEndDate);
          }
        }
      },
      error: (err) => {
        console.error('Erreur chargement configuration:', err);
      }
    });
    return obs;
  }

  updateConfiguration(data: { memberDiscount: number, discountStartDate?: string, discountEndDate?: string }): Observable<any> {
    const obs = this.http.put(this.apiUrl, data);
    obs.subscribe({
      next: () => {
        if (data.memberDiscount !== undefined) {
          this.memberDiscountSubject.next(data.memberDiscount);
        }
        if (data.discountEndDate !== undefined) {
          this.discountEndDateSubject.next(data.discountEndDate);
        }
      }
    });
    return obs;
  }

  updateDiscount(newDiscount: number): Observable<any> {
    const obs = this.http.put(this.apiUrl + '/discount', { memberDiscount: newDiscount });
    obs.subscribe({
      next: () => this.memberDiscountSubject.next(newDiscount)
    });
    return obs;
  }

  setMemberDiscount(discount: number) {
    this.memberDiscountSubject.next(discount);
  }

  setDiscountEndDate(date: string | null) {
    this.discountEndDateSubject.next(date);
  }
}
