import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { ProductService } from '../../services/product.service';
import { CategoryService } from '../../services/category.service';
import { CartItem, CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { ConfigService } from '../../services/config.service';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.css']
})
export class ProductDetailComponent implements OnInit {

  product: any = null;
  loading = true;
  quantity = 1;
  username: string | null = null;
  cartCount = 0;
  categoryMap: Map<number, string> = new Map();
  cartItems: CartItem[] = [];

  isLoggedIn = false;
  isAdmin = false;
  memberDiscount = 0;
  discountEndDate: string | null = null;

 alertMessage: string | null = null;
  alertType: 'success' | 'danger' | 'warning' = 'success';
  private alertTimer: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productService: ProductService,
    private categoryService: CategoryService,
    private cartService: CartService,
    private authService: AuthService,
    private configService: ConfigService
  ) {}

  ngOnInit() {
    this.username = this.authService.getUsername();
    this.isLoggedIn = !!this.username;

   const adminRes: any = this.authService.isAdmin();
    if (typeof adminRes === 'boolean') {
      this.isAdmin = adminRes;
    } else if (adminRes && typeof adminRes.subscribe === 'function') {
      adminRes.subscribe((val: boolean) => this.isAdmin = val);
    }

   this.configService.memberDiscount$.subscribe(discount => {
      this.memberDiscount = discount;
    });

    this.configService.discountEndDate$.subscribe(endDate => {
      this.discountEndDate = endDate;
    });

    this.cartService.getCartItems().subscribe(items => {
      this.cartItems = items;
    });

    this.cartService.getCartCount().subscribe(count => this.cartCount = count);
    this.loadCategoriesAndProduct();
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

  loadCategoriesAndProduct() {
    this.categoryService.getCategories().subscribe({
      next: categories => {
        categories.forEach(cat => {
          if (cat.id != null) {
            this.categoryMap.set(cat.id, cat.name);
          }
        });
        this.loadProduct();
      },
      error: err => {
        console.error('Error loading categories:', err);
        this.loadProduct();
      }
    });
  }

  loadProduct() {
    const productId = this.route.snapshot.paramMap.get('id');

    if (productId) {
      this.productService.getProductById(parseInt(productId)).subscribe({
        next: data => {
          const isSoftware = data && String(data.type) === 'SOFTWARE';

          this.product = {
            ...data,
            categoryName: isSoftware
              ? 'Logiciels & Applications'
              : (data.categoryId != null ? this.categoryMap.get(data.categoryId) || 'Matériel' : 'Matériel')
          };

          this.loading = false;
        },
        error: err => {
          console.error('Error loading product:', err);
          this.loading = false;
        }
      });
    }
  }

  increaseQuantity() {
    if (this.quantity < (this.product?.stock || 0)) {
      this.quantity++;
    }
  }

  decreaseQuantity() {
    if (this.quantity > 1) {
      this.quantity--;
    }
  }

  canGetMemberDiscount(): boolean {
    return this.isLoggedIn && this.memberDiscount > 0;
  }

  getDiscountedPrice(price: number): number {
    if (!this.canGetMemberDiscount()) return price;
    return Math.round(price * (1 - this.memberDiscount / 100));
  }

  calculateDiscount(): number {
    if (!this.product || !this.product.oldPrice) return 0;
    const discount = ((this.product.oldPrice - this.product.price) / this.product.oldPrice) * 100;
    return Math.round(discount);
  }

  addToCart() {
    this.cartService.addToCart(this.product, this.quantity).subscribe({
      next: () => {
        this.showAlert(`${this.quantity} x ${this.product.name} a été ajouté à votre panier avec succès !`, 'success');
        this.quantity = 1;
      },
      error: (err) => {
        this.showAlert("Impossible d'ajouter le produit au panier. Veuillez réessayer.", 'danger');
      }
    });
  }

  goHome() {
    this.router.navigate(['/']);
  }
}
