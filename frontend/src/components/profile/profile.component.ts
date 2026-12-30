import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { UserService } from '../../services/user.service';
import { WILAYAS } from '../../constants/wilayas.data';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, NgSelectModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {
  email = '';
  firstName = '';
  lastName = '';
  phone = '';
  address = '';
  city: string | null = null;

  wilayas = WILAYAS;

  loading = false;
  successMessage = '';
  errorMessage = '';

  constructor(
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadUserData();
  }

  loadUserData() {
    this.userService.getCurrentUserProfile().subscribe({
      next: (user: any) => {
      if (user) {
          this.email = user.email || '';
          this.firstName = user.firstName || '';
          this.lastName = user.lastName || '';
          this.phone = user.phone || '';
          this.address = user.address || '';
          this.city = user.city ? user.city.trim() : null;
          this.cdr.detectChanges(); // Force le rendu visuel
        }
      },
      error: (err) => {
        console.error("Erreur lors du chargement du profil", err);
      }
    });
  }

  onSubmit() {
    this.loading = true;
    this.successMessage = '';
    this.errorMessage = '';

    const formData = {
      phone: this.phone,
      address: this.address,
      city: this.city
    };

    this.userService.updateProfile(formData).subscribe({
      next: () => {
        this.loading = false;
        this.successMessage = 'Vos informations ont été mises à jour avec succès !';
        this.loadUserData();
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.error || 'Erreur lors de la mise à jour.';
      }
    });
  }
}
