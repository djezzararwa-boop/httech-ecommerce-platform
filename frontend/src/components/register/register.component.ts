import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { NgSelectModule } from '@ng-select/ng-select';
import { WILAYAS } from '../../constants/wilayas.data';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    CommonModule,
    HttpClientModule,
    NgSelectModule
  ],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  registerForm!: FormGroup;
  loading = false;
  submitted = false;
  error = '';
  success = '';
  showPassword = false;
  showConfirmPassword = false;
  wilayas = WILAYAS;

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.initForm();
  }

  initForm() {
    this.registerForm = this.formBuilder.group({
      firstName: ['', [Validators.required, Validators.maxLength(100)]],
      lastName: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [
        Validators.required,
        Validators.minLength(6),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
      ]],
      confirmPassword: ['', [Validators.required]],
      phone: ['', [Validators.pattern(/^(05|06|07)[0-9]{8}$/)]],
      address: [''],
      city: ['', [Validators.required]],
      terms: [false, [Validators.requiredTrue]]
    }, {
      validators: this.passwordMatchValidator
    });
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (!password || !confirmPassword) {
      return null;
    }

    return password.value === confirmPassword.value ? null : { passwordMismatch: true };
  }

  get f() {
    return this.registerForm.controls;
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  getPasswordStrength(): string {
    const password = this.registerForm.get('password')?.value || '';
    if (password.length === 0) return '';
    if (password.length < 6) return 'weak';

    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasDigit = /\d/.test(password);

    if (password.length >= 8 && hasLower && hasUpper && hasDigit) {
      return 'strong';
    }
    if (hasLower && hasUpper && hasDigit) {
      return 'medium';
    }
    return 'weak';
  }

  onSubmit() {
    this.submitted = true;
    this.error = '';
    this.success = '';

    if (this.registerForm.invalid) {
      this.error = 'Veuillez corriger les erreurs dans le formulaire avant de soumettre.';
      return;
    }

    this.loading = true;

    const formData = {
      firstName: this.registerForm.get('firstName')?.value.trim(),
      lastName: this.registerForm.get('lastName')?.value.trim(),
      username: (this.registerForm.get('firstName')?.value.trim() + ' ' + this.registerForm.get('lastName')?.value.trim()),
      email: this.registerForm.get('email')?.value.trim().toLowerCase(),
      password: this.registerForm.get('password')?.value,
      phone: this.registerForm.get('phone')?.value ? this.registerForm.get('phone')?.value.trim() : null,
      address: this.registerForm.get('address')?.value ? this.registerForm.get('address')?.value.trim() : null,
      city: this.registerForm.get('city')?.value,
      active: true
    };

    this.authService.register(formData).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Inscription réussie ! Redirection vers la connexion...';
        this.registerForm.reset();
        this.submitted = false;
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
      error: (err) => {
        this.loading = false;
         if (err.status === 409) {
          this.error = 'Cet adresse email est déjà associée à un compte existant.';
        } else if (err.error && typeof err.error === 'object') {
          this.error = err.error.message || 'Erreur de validation lors de l\'inscription.';
        } else if (typeof err.error === 'string') {
          this.error = err.error;
        } else {
          this.error = 'Échec de l\'inscription. Veuillez réessayer.';
        }
      }
    });
  }
}
