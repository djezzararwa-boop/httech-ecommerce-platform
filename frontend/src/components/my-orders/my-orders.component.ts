import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { OrderService } from '../../services/order.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-my-orders',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './my-orders.component.html',
  styleUrls: ['./my-orders.component.css']
})
export class MyOrdersComponent implements OnInit {
  orders: any[] = [];
  clientRiskData: any = null;
  loading = true;

  showAlert = false;
  alertMessage = '';
  alertType: 'success' | 'error' = 'success';

  constructor(
    private orderService: OrderService,
    private userService: UserService,
    public router: Router
  ) {}

  ngOnInit() {
    this.loadMyOrders();
    this.loadClientRisk();
  }

  loadMyOrders() {
    this.loading = true;
    this.userService.getOrdersForCurrentUser().subscribe({
      next: (data: any[]) => {
        this.orders = (data || []).sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        this.loading = false;
      },
      error: (err: any) => {
        console.error('Erreur chargement commandes:', err);
        this.loading = false;
        this.triggerAlert('Impossible de charger votre historique de commandes.', 'error');
      }
    });
  }

  loadClientRisk() {
    this.userService.getCurrentUserProfile().subscribe({
      next: (user: any) => {
        if (user && user.id) {
          this.orderService.getClientRiskAnalysis(user.id).subscribe({
            next: (riskData) => {
              this.clientRiskData = riskData;
            },
            error: (err) => {
              console.warn("Impossible de charger l'analyse des risques du client", err);
            }
          });
        }
      },
      error: (err) => {
        console.warn("Impossible de récupérer le profil utilisateur pour l'analyse de risque", err);
      }
    });
  }

  canCancel(status: string): boolean {
    return status === 'PENDING' || status === 'CONFIRMED';
  }

  cancelMyOrder(order: any) {
    if (!confirm(`Voulez-vous vraiment annuler la commande #${order.id} ? Les articles seront recrédités.`)) {
      return;
    }

    this.orderService.cancelOrder(order.id).subscribe({
      next: (updatedOrder: any) => {
        order.status = updatedOrder.status || 'CANCELLED';
        this.triggerAlert(`Votre commande #${order.id} a été annulée avec succès.`, 'success');
        this.loadClientRisk();
      },
      error: (err: any) => {
        console.error('Erreur annulation:', err);
        const errorMsg = err.error || 'Impossible d\'annuler cette commande.';
        this.triggerAlert(typeof errorMsg === 'string' ? errorMsg : 'Échec de l\'annulation.', 'error');
      }
    });
  }

  getMemberDiscountBadge(orderNotes: string): string | null {
    if (orderNotes && orderNotes.includes('[Client Membre')) {
      const match = orderNotes.match(/\[Client Membre - ([\d.]+)%\]/);
      if (match && match[1]) {
        return `Remise Membre (-${match[1]}%)`;
      }
      return 'Client Membre';
    }
    return null;
  }

  triggerAlert(message: string, type: 'success' | 'error') {
    this.alertMessage = message;
    this.alertType = type;
    this.showAlert = true;
    setTimeout(() => { this.showAlert = false; }, 4000);
  }
}
