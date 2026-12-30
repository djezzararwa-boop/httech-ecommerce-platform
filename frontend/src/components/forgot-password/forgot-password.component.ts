import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css']
})
export class ForgotPasswordComponent {
  email: string = '';
  message: string = '';
  error: string = '';
  loading: boolean = false;

  constructor(private authService: AuthService) {}

  onSubmit() {
    this.loading = true;
    this.message = '';
    this.error = '';

    this.authService.forgotPassword(this.email).subscribe({
      next: (res: any) => {
        this.message = 'Un e-mail de réinitialisation vous a été envoyé.';
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error.error || 'Une erreur est survenue.';
        this.loading = false;
      }
    });
  }
}
