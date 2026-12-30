import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminGuard } from '../guards/admin.guard';
import { AuthGuard } from '../guards/auth.guard';
import { AdminComponent } from '../components/admin/admin.component';

import { LoginComponent } from '../components/login/login.component';
import { RegisterComponent } from '../components/register/register.component';
import { HomeComponent } from '../components/home/home.component';
import { CartComponent } from '../components/cart/cart.component';
import { ProductDetailComponent } from '../components/product-detail/product-detail.component';
import { AdminCategoriesComponent } from '../components/admin/categories/admin-categories.component';
import { AdminProductsComponent } from '../components/admin/products/admin-products.component';
import { CheckoutComponent } from '../components/checkout/checkout.component';
import { OrderSuccessComponent } from '../components/order-success/order-success.component';
import { AdminOrdersComponent } from '../components/admin/orders/admin-orders.component';
import { AdminConfigurationComponent } from '../components/admin/configurations/admin-configuration.component';
import { MyOrdersComponent } from '../components/my-orders/my-orders.component';
import { ForgotPasswordComponent } from '../components/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from '../components/reset-password/reset-password.component';
import { ProfileComponent } from '../components/profile/profile.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'profile', component: ProfileComponent, canActivate: [AuthGuard] },

  { path: 'home', component: HomeComponent },
  { path: 'product/:id', component: ProductDetailComponent },
  { path: 'cart', component: CartComponent },
  { path: 'order-success', component: OrderSuccessComponent },
  { path: 'checkout', component: CheckoutComponent },
  {
    path: 'categories',
    component: AdminCategoriesComponent
  },
  {
    path: 'my-orders',
    component: MyOrdersComponent,
    canActivate: [AuthGuard]
  },

  { path: 'admin', component: AdminComponent, canActivate: [AdminGuard] },
  { path: 'admin/products', component: AdminProductsComponent, canActivate: [AdminGuard] },
  { path: 'admin/categories', component: AdminCategoriesComponent, canActivate: [AdminGuard] }, // Gardé pour la gestion complète par l'admin
  { path: 'admin/orders', component: AdminOrdersComponent, canActivate: [AdminGuard] },
  { path: 'admin/configurations', component: AdminConfigurationComponent, canActivate: [AdminGuard] },

  { path: '**', redirectTo: '/home' }
];
