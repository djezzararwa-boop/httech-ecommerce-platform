import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

import { PaginationComponent } from '../components/shared/pagination/pagination.component';
import { Product, ProductService } from './product.service';
import { CategoryService } from './category.service';
import { OrderService } from './order.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, RouterModule, PaginationComponent],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent implements OnInit {
  username: string = 'Admin';

  totalProducts = 0;
  totalCategories = 0;
  weeklySales = 0;
  monthlySales = 0;
  topProducts: any[] = [];
  topCustomers: any[] = [];

  products: Product[] = [];
  paginatedProducts: Product[] = [];
  loading = true;

  currentPage = 1;
  pageSize = 4;

  constructor(
    private router: Router,
    private productService: ProductService,
    private categoryService: CategoryService,
    private orderService: OrderService
  ) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.loading = true;

    this.productService.getProducts().subscribe({
      next: (products: Product[]) => {
        this.products = products || [];
        this.totalProducts = this.products.length;
        this.updatePaginatedProducts();
      },
      error: (err) => console.error('Erreur produits admin:', err)
    });

    this.categoryService.getCategories().subscribe({
      next: (categories: any[]) => {
        this.totalCategories = categories ? categories.length : 0;
      },
      error: (err) => console.error('Erreur catégories admin:', err)
    });

   this.orderService.getWeeklySales().subscribe({
      next: (sales: number) => {
        this.weeklySales = sales || 0;
      },
      error: (err) => console.error('Erreur ventes hebdo:', err)
    });

   this.orderService.getMonthlySales().subscribe({
      next: (sales: number) => {
        this.monthlySales = sales || 0;
      },
      error: (err) => console.error('Erreur ventes mensuelles:', err)
    });

   this.orderService.getTopSellingProducts().subscribe({
      next: (data: any[]) => {
        this.topProducts = data || [];
      },
      error: (err) => console.error('Erreur top produits:', err)
    });

   this.orderService.getTopLoyalCustomers().subscribe({
      next: (data: any[]) => {
        this.topCustomers = data || [];
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur top clients:', err);
        this.loading = false;
      }
    });
  }

  updatePaginatedProducts() {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedProducts = this.products.slice(startIndex, endIndex);
  }

  onPageChange(page: number) {
    this.currentPage = page;
    this.updatePaginatedProducts();
    window.scrollTo({ top: 300, behavior: 'smooth' });
  }

  navigateTo(section: string) {
    this.router.navigate([`/admin/${section}`]);
  }

  goToProductDetail(productId: number | undefined) {
    if (productId != null) {
      this.router.navigate(['/product', productId]);
    }
  }
}
