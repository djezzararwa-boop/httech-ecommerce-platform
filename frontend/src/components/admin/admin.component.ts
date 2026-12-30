import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ProductService, Product } from '../../services/product.service';
import { CategoryService } from '../../services/category.service';
import { UserService } from '../../services/user.service';
import { OrderService, OrderStatus } from '../../services/order.service';
import { PaginationComponent } from '../shared/pagination/pagination.component';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, RouterModule, PaginationComponent],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent implements OnInit {
  totalProducts = 0;
  totalCategories = 0;
  weeklySales = 0;
  monthlySales = 0;

  topProducts: any[] = [];
  topCustomers: any[] = [];

  pendingOrders: any[] = [];
  paginatedPendingOrders: any[] = [];
  totalPendingOrders = 0;

  clientRisks: { [userId: number]: any } = {};

  loading = true;

  currentPage = 1;
  pageSize = 5;

  constructor(
    private router: Router,
    private productService: ProductService,
    private categoryService: CategoryService,
    private orderService: OrderService,
    private userService: UserService
  ) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.loading = true;

    this.productService.getProducts().subscribe({
      next: (products: Product[]) => {
        this.totalProducts = products ? products.length : 0;
      },
      error: (err) => console.error('Erreur chargement produits admin:', err)
    });

    this.categoryService.getCategories().subscribe({
      next: (categories: any[]) => {
        this.totalCategories = categories ? categories.length : 0;
      },
      error: (err) => console.error('Erreur chargement catégories admin:', err)
    });

    this.orderService.getWeeklySales().subscribe({
      next: (sales: number) => {
        this.weeklySales = sales || 0;
      },
      error: (err) => console.error('Erreur ventes semaine:', err)
    });

    this.orderService.getMonthlySales().subscribe({
      next: (sales: number) => {
        this.monthlySales = sales || 0;
      },
      error: (err) => console.error('Erreur ventes mois:', err)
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
      },
      error: (err) => console.error('Erreur top clients:', err)
    });

    this.orderService.getAllOrdersForAdmin().subscribe({
      next: (orders: any[]) => {
        this.pendingOrders = (orders || []).filter(o =>
          !o.status || o.status === 'PENDING' || o.status === 'EN_ATTENTE'
        );
        this.totalPendingOrders = this.pendingOrders.length;
        this.updatePaginatedOrders();
        this.loading = false;

        this.loadClientRisksForPendingOrders();
      },
      error: (err) => {
        console.error('Erreur chargement commandes admin:', err);
        this.loading = false;
      }
    });
  }

  getMemberDiscountBadge(orderNotes: string): string | null {
    if (orderNotes && orderNotes.includes('[Client Membre')) {
      const match = orderNotes.match(/\[Client Membre - ([\d.]+)%\]/);
      if (match && match[1]) {
        return `Remise Membre (-${match[1]}%)`;
      }
      return 'Client Membre (Remise Appliquée)';
    }
    return null;
  }

  loadClientRisksForPendingOrders() {
    const uniqueUserIds = Array.from(new Set(this.pendingOrders.map(o => o.user?.id || o.userId).filter(id => id != null)));

    uniqueUserIds.forEach((userId: any) => {
      this.orderService.getClientRiskAnalysis(userId).subscribe({
        next: (riskData) => {
          this.clientRisks[userId] = riskData;
        },
        error: (err) => {
          console.warn(`Impossible de récupérer l'analyse de risque pour l'utilisateur ID [${userId}]`, err);
        }
      });
    });
  }

  updatePaginatedOrders() {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedPendingOrders = this.pendingOrders.slice(startIndex, endIndex);
  }

  onPageChange(page: number) {
    this.currentPage = page;
    this.updatePaginatedOrders();
    window.scrollTo({ top: 400, behavior: 'smooth' });
  }

  navigateTo(section: string) {
    this.router.navigate([`/admin/${section}`]);
  }

  updateOrderStatus(orderId: number, newStatus: string) {
    const statusTyped = newStatus as OrderStatus;

    this.orderService.updateOrderStatus(orderId, statusTyped).subscribe({
      next: () => {
        this.pendingOrders = this.pendingOrders.filter(o => o.id !== orderId);
        this.totalPendingOrders = this.pendingOrders.length;
        this.updatePaginatedOrders();
      },
      error: (err) => {
        console.error('Erreur lors de la mise à jour du statut :', err);
        alert("Impossible de modifier le statut de la commande.");
      }
    });
  }
}
