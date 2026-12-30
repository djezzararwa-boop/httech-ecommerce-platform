import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';

@Component({
  selector: 'app-order-success',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './order-success.component.html',
  styleUrls: ['./order-success.component.css']
})
export class OrderSuccessComponent implements OnInit {
  orderId: string = 'CMD-' + Math.floor(100000 + Math.random() * 900000);
  purchasedItems: any[] = [];
  totalAmount: number = 0;

  constructor(private route: ActivatedRoute, private router: Router) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['orderId']) {
        this.orderId = params['orderId'];
      }
    });

  const navigation = this.router.getCurrentNavigation();
    const state = navigation?.extras?.state || history.state;

    if (state && state['items']) {
      this.purchasedItems = state['items'];
      this.totalAmount = state['total'] || this.purchasedItems.reduce((sum, i) => sum + i.totalPrice, 0);
    }
  }

  goToHome() {
    this.router.navigate(['/']);
  }
}
