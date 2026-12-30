import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ProductService, Product, ProductType } from '../../services/product.service';
import { CategoryService, Category } from '../../services/category.service';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { ConfigService } from '../../services/config.service';
import { forkJoin, Subscription } from 'rxjs';
import { PaginationComponent } from '../shared/pagination/pagination.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, PaginationComponent],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit, OnDestroy {
  username: string | null = null;
  isLoggedIn = false;
  isAdmin = false;
  memberDiscount = 0;
  discountEndDate: string | null = null;

  products: Product[] = [];
  filteredProducts: Product[] = [];
  paginatedProducts: Product[] = [];
  categories: Category[] = [];
  categoryMap: Map<number, string> = new Map();

  selectedCategoryId = 0;
  searchTerm = '';
  sortBy = 'name';
  maxPrice: number = 10000000;

  currentPage = 1;
  pageSize = 6;

  cartCount = 0;
  loading = true;
  activeTab: 'HARDWARE' | 'SOFTWARE' = 'HARDWARE';

  isMobileFilterOpen: boolean = false;

  showAlertModal = false;
  alertTitle = '';
  alertMessage = '';
  alertType: 'success' | 'error' = 'success';
  autoCloseTimer: any;

  private routeSub: Subscription = new Subscription();
  private configSub: Subscription = new Subscription();
  private dateSub: Subscription = new Subscription();

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private cartService: CartService,
    private authService: AuthService,
    private storeConfigService: ConfigService,
    public router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    const authStatus = this.authService.isLoggedIn();
    if (typeof authStatus === 'boolean') {
      this.isLoggedIn = authStatus;
    } else {
      authStatus.subscribe(status => this.isLoggedIn = status);
    }

    this.username = this.authService.getUsername();
    this.checkAdminRole();

    this.loadStoreConfiguration();

    if (this.storeConfigService.discountEndDate$) {
      this.dateSub = this.storeConfigService.discountEndDate$.subscribe(endDate => {
        this.discountEndDate = endDate;
      });
    }

    this.cartService.getCartCount().subscribe(count => this.cartCount = count);

    this.routeSub = this.route.queryParams.subscribe(params => {
      const type = params['type'];
      if (type === 'SOFTWARE' || type === 'HARDWARE') {
        this.activeTab = type;
      } else {
        this.activeTab = 'HARDWARE';
      }

      if (this.products.length > 0) {
        this.filterAndSort();
      } else {
        this.loadDataWithOrder();
      }
    });
  }

  ngOnDestroy() {
    if (this.routeSub) this.routeSub.unsubscribe();
    if (this.configSub) this.configSub.unsubscribe();
    if (this.dateSub) this.dateSub.unsubscribe();
    if (this.autoCloseTimer) clearTimeout(this.autoCloseTimer);
    document.body.style.overflow = 'auto';
  }

  checkAdminRole() {
    if (typeof this.authService.isAdmin === 'function') {
      this.isAdmin = this.authService.isAdmin();
    } else {
      const roles = typeof this.authService.getRoles === 'function' ? this.authService.getRoles() : [];
      this.isAdmin = roles.some((role: string) =>
        role.toUpperCase() === 'ROLE_ADMIN' || role.toUpperCase() === 'ADMIN'
      );
    }
  }

  canGetMemberDiscount(): boolean {
    return this.isLoggedIn && !this.isAdmin && this.memberDiscount > 0;
  }

  loadStoreConfiguration() {
    this.storeConfigService.loadConfiguration().subscribe({
      next: (config: any) => {
        if (config) {
          if (config.memberDiscount !== undefined && config.memberDiscount !== null) {
            this.memberDiscount = config.memberDiscount;
            this.storeConfigService.setMemberDiscount(config.memberDiscount);
          }
          if (config.discountEndDate !== undefined) {
            this.discountEndDate = config.discountEndDate;
            this.storeConfigService.setDiscountEndDate(config.discountEndDate);
          }
        }
      },
      error: (err) => {
        console.error('Erreur chargement configuration:', err);
      }
    });

    if (this.storeConfigService.memberDiscount$) {
      this.configSub = this.storeConfigService.memberDiscount$.subscribe(discount => {
        if (discount !== undefined && discount !== null) {
          this.memberDiscount = discount;
        }
      });
    }
  }

  loadDataWithOrder() {
    this.loading = true;
    forkJoin({
      categories: this.categoryService.getCategories(),
      products: this.productService.getProducts()
    }).subscribe({
      next: (res) => {
        this.categories = res.categories;
        this.categoryMap.clear();
        res.categories.forEach(cat => {
          if (cat.id != null) this.categoryMap.set(Number(cat.id), cat.name);
        });

        this.products = res.products.map(p => {
          const typeStr = p.type ? String(p.type) : 'HARDWARE';
          const finalStock = typeStr === 'SOFTWARE' ? 99999 : (p.stock ?? 0);

          return {
            ...p,
            stock: finalStock,
            type: typeStr as ProductType,
            categoryName: typeStr === 'SOFTWARE'
              ? 'Logiciels & Applications'
              : (p.categoryId != null ? this.categoryMap.get(Number(p.categoryId)) || 'Matériel' : 'Matériel')
          };
        });

        this.filterAndSort();
        this.loading = false;
      },
      error: err => {
        console.error('Erreur de chargement:', err);
        this.loading = false;
      }
    });
  }

  getDiscountedPrice(originalPrice: number): number {
    if (!this.canGetMemberDiscount()) return originalPrice;
    return originalPrice * (1 - (this.memberDiscount / 100));
  }

  switchTab(tab: 'HARDWARE' | 'SOFTWARE') {
    this.activeTab = tab;
    this.currentPage = 1;
    this.router.navigate([], { queryParams: { type: tab }, queryParamsHandling: 'merge' });
    this.filterAndSort();
  }

  filterAndSort() {
    let result = this.products.filter(p => String(p.type) === this.activeTab);

    if (Number(this.selectedCategoryId) > 0) {
      result = result.filter(p => Number(p.categoryId) === Number(this.selectedCategoryId));
    }

    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      result = result.filter(p => p.name.toLowerCase().includes(term) || (p.description?.toLowerCase().includes(term) ?? false));
    }

    result = result.filter(p => p.price <= this.maxPrice);

    if (this.sortBy === 'price-low') result.sort((a, b) => a.price - b.price);
    else if (this.sortBy === 'price-high') result.sort((a, b) => b.price - a.price);
    else result.sort((a, b) => a.name.localeCompare(b.name));

    this.filteredProducts = result;
    this.currentPage = 1;
    this.updatePaginatedProducts();
  }

  updatePaginatedProducts() {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedProducts = this.filteredProducts.slice(startIndex, endIndex);
  }

  onPageChange(page: number) {
    this.currentPage = page;
    this.updatePaginatedProducts();
    window.scrollTo({ top: 400, behavior: 'smooth' });
  }

  onCategoryChange() { this.filterAndSort(); }
  onSearchChange() { this.filterAndSort(); }
  onSortChange() { this.filterAndSort(); }
  onPriceChange() { this.filterAndSort(); }

  toggleMobileFilter() {
    this.isMobileFilterOpen = !this.isMobileFilterOpen;
    document.body.style.overflow = this.isMobileFilterOpen ? 'hidden' : 'auto';
  }

  selectCategoryMobile(catId: number) {
    this.selectedCategoryId = catId;
    this.onCategoryChange();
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
  }

  addToCart(product: Product) {
    this.cartService.addToCart(product, 1).subscribe({
      next: () => {
        if (product.stock !== undefined && product.stock > 0 && product.stock < 99999) {
          product.stock -= 1;
        }

        this.triggerModal(
          "Ajouté au panier !",
          `"${product.name}" a bien été ajouté à votre panier.`,
          "success"
        );
      },
      error: () => {
        this.triggerModal(
          "Erreur",
          "Impossible d'ajouter le produit au panier.",
          "error"
        );
      }
    });
  }

  goToProductDetail(productId: number | undefined) {
    if (productId != null) this.router.navigate(['/product', productId]);
  }

  navigateToLogin() {
    this.router.navigate(['/login']);
  }

  navigateToRegister() {
    this.router.navigate(['/register']);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
