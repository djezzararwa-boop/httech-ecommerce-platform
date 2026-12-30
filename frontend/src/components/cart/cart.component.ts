import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CartService, CartItem } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { ConfigService } from '../../services/config.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css']
})
export class CartComponent implements OnInit {
  cartItems: CartItem[] = [];
  cartTotal = 0;
  discountAmount = 0;
  memberDiscountPercentage = 0;
  isLoggedIn = false;
  loading = true;

  // Variables pour codes promo additionnels si besoin
  promoCodeInput = '';
  appliedPromoCode = '';
  extraPromoPercentage = 0;

  // Gestion des alertes élégantes
  alertMessage: string | null = null;
  alertType: 'success' | 'danger' | 'warning' = 'success';
  private alertTimer: any;

  constructor(
    private cartService: CartService,
    private authService: AuthService,
    private configService: ConfigService,
    private router: Router
  ) {}

  ngOnInit() {
    this.isLoggedIn = this.authService.isAuthenticated();

    // Écoute des remises membres dynamiques
    this.configService.memberDiscount$.subscribe(discount => {
      this.memberDiscountPercentage = discount;
      this.calculateTotal();
    });

    this.cartService.getCartItems().subscribe(items => {
      this.cartItems = items;
      this.calculateTotal();
      this.loading = false;
    });

    this.cartService.loadCart();
  }

  showAlert(message: string, type: 'success' | 'danger' | 'warning' = 'success') {
    this.alertMessage = message;
    this.alertType = type;

    if (this.alertTimer) {
      clearTimeout(this.alertTimer);
    }

    this.alertTimer = setTimeout(() => {
      this.alertMessage = null;
    }, 4000);
  }

  get subtotal(): number {
    return this.cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }

  canGetMemberDiscount(): boolean {
    return this.isLoggedIn && this.memberDiscountPercentage > 0;
  }

  calculateTotal() {
    const rawSubtotal = this.subtotal;
    let totalDiscount = 0;

    // 1. Remise membre connectée
    if (this.canGetMemberDiscount()) {
      totalDiscount += (rawSubtotal * this.memberDiscountPercentage) / 100;
    }

    // 2. Remise code promo additionnel
    if (this.extraPromoPercentage > 0) {
      const remainingAfterMember = rawSubtotal - totalDiscount;
      totalDiscount += (remainingAfterMember * this.extraPromoPercentage) / 100;
    }

    this.discountAmount = totalDiscount;
    this.cartTotal = Math.max(0, rawSubtotal - this.discountAmount);
  }

  applyPromoCode() {
    const code = this.promoCodeInput.trim().toUpperCase();

    if (!code) {
      this.showAlert('Veuillez entrer un code promo valide.', 'warning');
      return;
    }

    if (code === 'HTTECH20') {
      this.extraPromoPercentage = 20;
      this.appliedPromoCode = 'HTTECH20';
      this.showAlert('Code promo "HTTECH20" (20% de réduction) appliqué avec succès !', 'success');
    } else if (code === 'WELCOME10') {
      this.extraPromoPercentage = 10;
      this.appliedPromoCode = 'WELCOME10';
      this.showAlert('Code promo de bienvenue (10%) appliqué !', 'success');
    } else {
      this.showAlert('Code promo invalide ou expiré.', 'danger');
      return;
    }

    this.calculateTotal();
  }

  removePromoCode() {
    this.extraPromoPercentage = 0;
    this.appliedPromoCode = '';
    this.promoCodeInput = '';
    this.calculateTotal();
    this.showAlert('Code promo retiré.', 'warning');
  }

  updateQuantity(item: CartItem, quantity: string) {
    const qty = parseInt(quantity);

    if (isNaN(qty) || qty < 1) {
      item.quantity = 1;
      return;
    }

    if (item.type === 'SOFTWARE') {
      item.quantity = 1;
      return;
    }

    item.quantity = qty;
    item.totalPrice = item.price * qty;

    if (this.isLoggedIn) {
      this.cartService.updateCartQuantity(item.productId, qty);
    } else {
      localStorage.setItem('guestCart', JSON.stringify(this.cartItems));
      this.cartService.loadCart();
    }
    this.calculateTotal();
  }

  removeItem(item: CartItem) {
    if (this.isLoggedIn) {
      this.cartService.removeFromCart(item.productId);
    } else {
      const cart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const updatedCart = cart.filter((i: any) => i.productId !== item.productId);
      localStorage.setItem('guestCart', JSON.stringify(updatedCart));
      this.cartService.loadCart();
    }
    this.showAlert(`${item.name} a été retiré du panier.`, 'warning');
  }

  clearCart() {
    if (confirm('Voulez-vous vraiment vider votre panier ?')) {
      this.removePromoCode();
      this.cartService.clearCart();
      this.showAlert('Votre panier a été vidé.', 'warning');
    }
  }

  continueShopping() {
    this.router.navigate(['/']);
  }

  checkout() {
    this.router.navigate(['/checkout']);
  }
}
