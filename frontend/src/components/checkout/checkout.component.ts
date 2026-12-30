import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { CartService, CartItem } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { WILAYAS } from '../../constants/wilayas.data';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { ConfigService } from '../../services/config.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, NgSelectModule],
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.css']
})
export class CheckoutComponent implements OnInit, OnDestroy {
  cartItems: CartItem[] = [];
  subtotal = 0;
  discountAmount = 0;
  cartTotal = 0;

  memberDiscountPercentage = 0;
  isLoggedIn = false;
  isSubmitting = false;
  wilayas = WILAYAS;

  checkoutForm = {
    username: '',
    email: '',
    firstName: '',
    lastName: '',
    shippingAddress: '',
    city: null as string | null,
    phone: '',
    orderNotes: '',
    deliveryMethod: 'HOME'
  };

  showAlertModal = false;
  alertTitle = '';
  alertMessage = '';
  alertType: 'success' | 'error' = 'success';
  autoCloseTimer: any;

  private createdOrderId: any = null;
  private purchasedItemsSnapshot: CartItem[] = [];
  private cartSubscription!: Subscription;
  private configSubscription!: Subscription;

  constructor(
    private cartService: CartService,
    private orderService: OrderService,
    private authService: AuthService,
    private userService: UserService,
    private configService: ConfigService,
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit() {
    this.isLoggedIn = this.authService.isAuthenticated();

    this.configSubscription = this.configService.memberDiscount$.subscribe(discount => {
      this.memberDiscountPercentage = discount;
      this.calculateTotals();
    });

    this.cartSubscription = this.cartService.cartItems$.subscribe(items => {
      this.cartItems = items;
      this.calculateTotals();
    });

    this.cartService.loadCart();
    this.loadConnectedUserProfile();
  }

  calculateTotals() {
    this.subtotal = this.cartItems.reduce((sum, i) => sum + (i.price * i.quantity), 0);

    if (this.isLoggedIn && this.memberDiscountPercentage > 0) {
      this.discountAmount = (this.subtotal * this.memberDiscountPercentage) / 100;
    } else {
      this.discountAmount = 0;
    }

    this.cartTotal = Math.max(0, this.subtotal - this.discountAmount);
  }

  loadConnectedUserProfile() {
    if (!this.isLoggedIn) {
      return;
    }

    this.userService.getCurrentUserProfile().subscribe({
      next: (userData: any) => {
        if (userData) {

          this.checkoutForm.firstName = userData.firstName || '';
          this.checkoutForm.lastName = userData.lastName || '';
          this.checkoutForm.email = userData.email || '';
          this.checkoutForm.phone = userData.phone || '';
          this.checkoutForm.shippingAddress = userData.address || userData.shippingAddress || '';

        const rawCity = userData.city || userData.wilaya || userData.address?.city || userData.address?.wilaya || userData.state;


          if (rawCity) {
            const cleanString = (str: any) =>
              String(str).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

            const target = cleanString(rawCity);

            const foundWilaya = this.wilayas.find(w =>
              cleanString(w.name) === target ||
              cleanString(w.nameAr) === target ||
              w.id === Number(rawCity) ||
              cleanString(w.name).includes(target) ||
              target.includes(cleanString(w.name))
            );

            if (foundWilaya) {
              this.checkoutForm.city = foundWilaya.name;
           } else {
             this.checkoutForm.city = String(rawCity);
          }
          }

          this.updateUsername();
        }
      },
      error: (err) => {
        console.error('Erreur lors du chargement du profil connecté :', err);
      }
    });
  }

  updateUsername() {
    const first = (this.checkoutForm.firstName || '').trim();
    const last = (this.checkoutForm.lastName || '').trim();

    if (first && last) {
      this.checkoutForm.username = `${first} ${last}`;
    } else if (first) {
      this.checkoutForm.username = first;
    } else if (last) {
      this.checkoutForm.username = last;
    } else {
      this.checkoutForm.username = '';
    }
  }

  ngOnDestroy() {
    if (this.cartSubscription) this.cartSubscription.unsubscribe();
    if (this.configSubscription) this.configSubscription.unsubscribe();
    if (this.autoCloseTimer) clearTimeout(this.autoCloseTimer);
  }

  goHome() {
    this.router.navigate(['/']);
  }

  triggerModal(title: string, message: string, type: 'success' | 'error') {
    this.alertTitle = title;
    this.alertMessage = message;
    this.alertType = type;
    this.showAlertModal = true;

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (this.autoCloseTimer) clearTimeout(this.autoCloseTimer);

    this.autoCloseTimer = setTimeout(() => {
      this.closeAlertModal();
    }, 4000);
  }

  closeAlertModal() {
    if (this.autoCloseTimer) clearTimeout(this.autoCloseTimer);
    this.showAlertModal = false;

    if (this.alertType === 'success') {
      this.router.navigate(['/order-success'], {
        queryParams: {
          orderId: this.createdOrderId || 'CMD-' + Math.floor(100000 + Math.random() * 900000)
        },
        state: {
          items: this.purchasedItemsSnapshot
        }
      });
    }
  }

  submitOrder(form: NgForm) {
    if (this.cartItems.length === 0 || form.invalid) {
      Object.keys(form.controls).forEach(field => {
        const control = form.controls[field];
        control.markAsTouched();
      });
      return;
    }

    this.isSubmitting = true;
    this.updateUsername();
    this.purchasedItemsSnapshot = [...this.cartItems];

    let finalCity = '';
    if (this.checkoutForm.city) {
      if (typeof this.checkoutForm.city === 'object' && this.checkoutForm.city !== null) {
        finalCity = (this.checkoutForm.city as any).name || '';
      } else {
        finalCity = String(this.checkoutForm.city);
      }
    }

    const orderPayload = {
      ...this.checkoutForm,
      city: finalCity,
      totalAmount: this.cartTotal,
      discountAmount: this.discountAmount
    };

    this.orderService.createOrder(orderPayload, this.cartItems).subscribe({
      next: (res: any) => {
        this.isSubmitting = false;
        this.createdOrderId = res?.id || res?.orderId || null;

        this.cartService.clearCart();

        form.resetForm({
          deliveryMethod: 'HOME'
        });

        this.triggerModal(
          "Commande confirmée avec succès !",
          "Votre commande a bien été enregistrée. Redirection en cours...",
          "success"
        );
      },
      error: (err) => {
        this.isSubmitting = false;
        console.error(err);
        this.triggerModal(
          "Une erreur est survenue",
          "Impossible de valider votre commande pour le moment. Veuillez réessayer.",
          "error"
        );
      }
    });
  }
}
