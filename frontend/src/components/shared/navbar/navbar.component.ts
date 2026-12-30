import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { CartService } from '../../../services/cart.service';
import { AuthService } from '../../../services/auth.service';
import { ConfigService } from '../../../services/config.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLinkActive, RouterLink],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit, OnDestroy {

  username: string | null = null;
  cartCount = 0;
  isAuthenticated = false;
  isAdmin = false;
  memberDiscount = 0;

  private authSub!: Subscription;
  private cartSub!: Subscription;
  private configSub!: Subscription;

  constructor(
    private router: Router,
    private cartService: CartService,
    private authService: AuthService,
    private storeConfigService: ConfigService
  ) {}

  ngOnInit() {

    this.authSub = this.authService.isLoggedIn().subscribe(isLogged => {
      this.isAuthenticated = isLogged;
      if (isLogged) {
        this.username = this.authService.getUsername();
        this.isAdmin = this.authService.isAdmin();
      } else {
        this.username = null;
        this.isAdmin = false;
      }
    });


    this.cartSub = this.cartService.getCartCount().subscribe(count => {
      this.cartCount = count;
    });


    this.configSub = this.storeConfigService.memberDiscount$.subscribe(discount => {
      this.memberDiscount = discount;
    });
  }

  ngOnDestroy() {
    if (this.authSub) this.authSub.unsubscribe();
    if (this.cartSub) this.cartSub.unsubscribe();
    if (this.configSub) this.configSub.unsubscribe();
  }


  navigateTo(route: string) {
    if (route === 'home') {
      this.router.navigate(['/home']);
    } else {
      this.router.navigate([`/${route}`]);
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/home']);
  }
}
