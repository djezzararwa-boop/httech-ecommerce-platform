import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ConfigService } from '../../../services/config.service';

@Component({
  selector: 'app-admin-configuration',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './admin-configuration.component.html',
  styleUrls: ['./admin-configuration.component.css']
})
export class AdminConfigurationComponent implements OnInit {
  configForm!: FormGroup;
  loading = false;
  successMessage = '';
  errorMessage = '';

  constructor(private fb: FormBuilder, private storeConfigService: ConfigService) {
    this.configForm = this.fb.group({
      memberDiscount: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
      discountStartDate: [null],
      discountEndDate: [null]
    }, { validators: this.dateRangeValidator });
  }

 dateRangeValidator(group: AbstractControl): ValidationErrors | null {
    const start = group.get('discountStartDate')?.value;
    const end = group.get('discountEndDate')?.value;
    if (start && end && new Date(end) <= new Date(start)) {
      return { dateOrderInvalid: true };
    }
    return null;
  }

  ngOnInit() {
    this.loadConfiguration();
  }

  loadConfiguration() {
    this.storeConfigService.loadConfiguration().subscribe({
      next: (config: any) => {
        if (config) {
          this.configForm.patchValue({
            memberDiscount: config.memberDiscount ?? 0,
            discountStartDate: config.discountStartDate ? config.discountStartDate.slice(0, 16) : null,
            discountEndDate: config.discountEndDate ? config.discountEndDate.slice(0, 16) : null
          }, { emitEvent: false });
        }
      },
      error: () => {
        this.errorMessage = '❌ Erreur lors du chargement de la configuration.';
      }
    });
  }
  saveConfiguration() {
    if (this.configForm.invalid) return;

    this.loading = true;
    this.successMessage = '';
    this.errorMessage = '';

    const formValues = this.configForm.value;

    this.storeConfigService.updateConfiguration(formValues).subscribe({
      next: () => {
        this.successMessage = '✨ Configuration de la boutique mise à jour avec succès !';
        this.loading = false;
        setTimeout(() => this.successMessage = '', 4000);
      },
      error: () => {
        this.errorMessage = '❌ Une erreur est survenue lors de l\'enregistrement des modifications.';
        this.loading = false;
      }
    });
  }
}
