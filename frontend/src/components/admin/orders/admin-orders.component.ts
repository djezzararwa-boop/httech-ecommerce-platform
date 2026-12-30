import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService, OrderStatus } from '../../../services/order.service';
import { Router } from '@angular/router';
import { PaginationComponent } from '../../shared/pagination/pagination.component';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  templateUrl: './admin-orders.component.html',
  styleUrls: ['./admin-orders.component.css']
})
export class AdminOrdersComponent implements OnInit {
  orders: any[] = [];
  filteredOrders: any[] = [];
  loading = true;
  selectedStatusFilter = 'ALL';

  clientRisks: { [userId: number]: any } = {};
currentPage = 1;
  pageSize = 10;

  showAlert = false;
  alertMessage = '';
  alertType: 'success' | 'error' = 'success';
  alertIcon = 'fa-check-circle';

  constructor(
    private orderService: OrderService,
    public router: Router
  ) {}

  ngOnInit() {
    console.info('[FRONT LOG] Initialisation du composant AdminOrdersComponent...');
    this.loadAllOrders();
  }

  loadAllOrders() {
    this.loading = true;
    console.info('[FRONT LOG] Chargement de toutes les commandes depuis le serveur...');

    this.orderService.getAllOrdersForAdmin().subscribe({
      next: (data) => {
        this.orders = data.sort((a: any, b: any) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

        this.filterOrders();
        this.loading = false;
        console.info(`[FRONT LOG] Succès : ${this.orders.length} commandes chargées.`);

        this.loadClientRisksForOrders();
      },
      error: (err) => {
        console.error('[FRONT LOG ERROR] Erreur lors du chargement des commandes :', err);
        this.loading = false;
        this.triggerAlert('Impossible de charger les commandes.', 'error');
      }
    });
  }

 loadClientRisksForOrders() {
    const uniqueUserIds = Array.from(new Set(
      this.orders.map(o => {
        return o.user?.id || o.userId || (typeof o.user === 'number' ? o.user : null);
      }).filter(id => id != null)
    )) as number[];

    if (uniqueUserIds.length === 0) return;

    console.info(`[FRONT LOG] Analyse groupée des risques pour ${uniqueUserIds.length} utilisateurs uniques...`, uniqueUserIds);

    this.orderService.getClientRisksBatch(uniqueUserIds).subscribe({
      next: (riskMap) => {
        this.clientRisks = riskMap;
        console.info('[FRONT LOG] Succès : Analyses de risques chargées en batch.', riskMap);
      },
      error: (err) => {
        console.warn('[FRONT LOG WARN] Impossible de récupérer l\'analyse de risque groupée', err);
      }
    });
  }

  filterOrders() {
    this.currentPage = 1;
    if (this.selectedStatusFilter === 'ALL') {
      this.filteredOrders = this.orders;
    } else {
      this.filteredOrders = this.orders.filter(o => o.status === this.selectedStatusFilter);
    }
    console.info(`[FRONT LOG] Filtre appliqué : [${this.selectedStatusFilter}] -> ${this.filteredOrders.length} résultats.`);
  }

  get paginatedOrders() {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return this.filteredOrders.slice(startIndex, startIndex + this.pageSize);
  }

  onPageChange(page: number) {
    this.currentPage = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onStatusChange(order: any, newStatus: string) {
    const previousStatus = order.status;
    console.info(`[FRONT LOG] Demande de modification de statut pour la commande #${order.id} : ${previousStatus} -> ${newStatus}`);

    this.orderService.updateOrderStatus(order.id, newStatus as OrderStatus).subscribe({
      next: (updatedOrder: any) => {
        order.status = updatedOrder.status || newStatus;
        if (updatedOrder.orderNotes) {
          order.orderNotes = updatedOrder.orderNotes;
        }
        console.info(`[FRONT LOG] Succès back-end : Commande #${order.id} mise à jour au statut [${order.status}]`);
        this.triggerAlert(`Statut de la commande #${order.id} mis à jour avec succès.`, 'success');
      },
      error: (err) => {
        console.error(`[FRONT LOG ERROR] Le serveur a rejeté la mise à jour de la commande #${order.id} :`, err);
        order.status = previousStatus;

        let backendErrorMessage = 'Échec de la mise à jour du statut.';
        if (err.error) {
          if (typeof err.error === 'string') {
            backendErrorMessage = err.error;
          } else if (err.error.message) {
            backendErrorMessage = err.error.message;
          }
        }

        this.triggerAlert(backendErrorMessage, 'error');
      }
    });
  }

  cancelOrderByAdmin(order: any) {
    if (!confirm(`Êtes-vous sûr de vouloir annuler la commande #${order.id} ? Les stocks des produits seront automatiquement recrédités.`)) {
      return;
    }

    console.info(`[FRONT LOG] Envoi de la demande d'annulation administrative pour la commande #${order.id}`);

    this.orderService.cancelOrderByAdmin(order.id).subscribe({
      next: (response: any) => {
        order.status = 'CANCELLED';

        if (response && response.orderNotes) {
          order.orderNotes = response.orderNotes;
        }

        console.info(`[FRONT LOG] Succès back-end : Commande #${order.id} annulée.`);
        this.triggerAlert(`Commande #${order.id} annulée avec succès. Stocks recrédités.`, 'success');
        this.filterOrders();
      },
      error: (err) => {
        console.error(`[FRONT LOG ERROR] Échec de l'annulation de la commande #${order.id} :`, err);

        let backendErrorMessage = 'Impossible d\'annuler cette commande.';
        if (err.error) {
          backendErrorMessage = typeof err.error === 'string' ? err.error : (err.error.message || backendErrorMessage);
        }

        this.triggerAlert(backendErrorMessage, 'error');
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

  downloadOrderInvoice(order: any) {
    console.info(`[FRONT LOG] Génération du bon de commande pour la référence #ORD-${order.id}`);
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      this.triggerAlert("Veuillez autoriser les fenêtres pop-up pour télécharger le bon.", 'error');
      return;
    }

    const discountInfo = this.getMemberDiscountBadge(order.orderNotes);
    const clientTypeLabel = discountInfo ? `<span style="color: #059669; font-weight: bold;">${discountInfo}</span>` : `<span style="color: #4b5563;">Client Passager (Plein tarif)</span>`;

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <title>Bon de Commande #ORD-${order.id}</title>
        <style>
          body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #111827; background-color: #ffffff; margin: 0; padding: 40px; }
          .invoice-container { max-width: 800px; margin: auto; border: 1px solid #e5e7eb; border-radius: 12px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 20px; margin-bottom: 30px; }
          .brand h2 { margin: 0; color: #111827; font-size: 24px; letter-spacing: 0.5px; }
          .brand p { margin: 4px 0 0; color: #6b7280; font-size: 13px; }
          .invoice-info { text-align: right; }
          .invoice-info h3 { margin: 0; color: #d97706; font-size: 20px; }
          .invoice-info p { margin: 4px 0 0; color: #6b7280; font-size: 13px; }
          .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
          .card-box { background-color: #f9fafb; border-radius: 8px; padding: 20px; }
          .card-box h4 { margin: 0 0 10px 0; font-size: 14px; color: #374151; text-transform: uppercase; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; }
          .card-box p { margin: 6px 0; font-size: 13px; color: #4b5563; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          th { background-color: #111827; color: #ffffff; text-align: left; padding: 12px 16px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
          td { padding: 12px 16px; font-size: 13px; border-bottom: 1px solid #e5e7eb; color: #374151; }
          .text-right { text-align: right; }
          .text-center { text-align: center; }
          .total-section { display: flex; justify-content: flex-end; margin-top: 20px; }
          .total-box { background-color: #f9fafb; border-radius: 8px; padding: 15px 25px; width: 280px; display: flex; justify-content: space-between; align-items: center; border: 1px solid #e5e7eb; }
          .total-box span:first-child { font-weight: bold; color: #111827; font-size: 14px; }
          .total-box span:last-child { font-weight: 800; color: #d97706; font-size: 18px; }
          .footer { text-align: center; margin-top: 40px; border-top: 1px solid #e5e7eb; padding-top: 20px; color: #9ca3af; font-size: 11px; }
          @media print { body { padding: 0; } .invoice-container { border: none; box-shadow: none; padding: 0; } }
        </style>
      </head>
      <body>
        <div class="invoice-container">
          <div class="header">
            <div class="brand">
              <h2>HTTECH</h2>
              <p>Plateforme e-commerce haut de gamme</p>
            </div>
            <div class="invoice-info">
              <h3>BON DE COMMANDE</h3>
              <p><strong>Réf :</strong> #ORD-${order.id}</p>
              <p><strong>Date :</strong> ${new Date(order.createdAt).toLocaleString()}</p>
            </div>
          </div>

          <div class="details-grid">
            <div class="card-box">
              <h4>Informations Client</h4>
              <p><strong>Nom :</strong> ${order.firstName} ${order.lastName}</p>
              <p><strong>Email :</strong> ${order.email || order.user?.email || 'Non renseigné'}</p>
              <p><strong>Téléphone :</strong> ${order.phone}</p>
              <p><strong>Ville :</strong> ${order.city}</p>
              <p><strong>Adresse :</strong> ${order.shippingAddress}</p>
              <p><strong>Type / Avantage :</strong> ${clientTypeLabel}</p>
            </div>
            <div class="card-box">
              <h4>Détails de Livraison</h4>
              <p><strong>Mode de livraison :</strong> ${order.deliveryMethod}</p>
              <p><strong>Statut actuel :</strong> <span style="color: #059669; font-weight: bold;">${order.status}</span></p>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th class="text-center" style="width: 50px;">N°</th>
                <th>Produit</th>
                <th class="text-center">Qté</th>
                <th class="text-right">Prix Unitaire</th>
                <th class="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              ${order.items.map((i: any, index: number) => `
                <tr>
                  <td class="text-center" style="color: #9ca3af; font-weight: bold;">${index + 1}</td>
                  <td><strong>${i.productName}</strong></td>
                  <td class="text-center">${i.quantity}</td>
                  <td class="text-right">${i.unitPrice} DZ</td>
                  <td class="text-right" style="font-weight: bold;">${i.quantity * i.unitPrice} DZ</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="total-section">
            <div class="total-box">
              <span>TOTAL PAYÉ :</span>
              <span>${order.totalPrice} DZ</span>
            </div>
          </div>

          <div class="footer">
            <p>Merci pour votre confiance ! - HTTECH © 2026</p>
            <p>Ce document fait office de bon de commande officiel.</p>
          </div>
        </div>
        <script>
          window.onload = function() {
            window.print();
          }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    this.triggerAlert(`Le bon de commande #${order.id} est prêt à être imprimé ou enregistré en PDF.`, 'success');
  }

  triggerAlert(message: string, type: 'success' | 'error') {
    this.alertMessage = message;
    this.alertType = type;
    this.alertIcon = type === 'success' ? 'fa-check-circle' : 'fa-triangle-exclamation';
    this.showAlert = true;
    setTimeout(() => {
      this.showAlert = false;
    }, 4000);
  }
}
