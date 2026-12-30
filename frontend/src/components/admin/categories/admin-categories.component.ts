import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CategoryService, Category } from '../../../services/category.service';
import { AuthService } from '../../../services/auth.service';
import { Router } from '@angular/router';
import { PaginationComponent } from '../../shared/pagination/pagination.component';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, PaginationComponent],
  templateUrl: './admin-categories.component.html',
  styleUrls: ['./admin-categories.component.css']
})
export class AdminCategoriesComponent implements OnInit {
  categories: Category[] = [];
  loading = true;
  username: string | null = null;
  isAdmin = false;

  showForm = false;
  editingCategory: Category | null = null;
  categoryForm!: FormGroup;
  formLoading = false;
  formError = '';
  formSuccess = '';

  searchTerm = '';
  imagePreview: string | null = null;
  imageFile: File | null = null;

  selectedCategory: Category | null = null;
  categoryProducts: any[] = [];
  loadingProducts = false;

  currentPage = 1;
  pageSize = 10;

  productCurrentPage = 1;
  productPageSize = 6;

  constructor(
    private categoryService: CategoryService,
    private authService: AuthService,
    public router: Router,
    private fb: FormBuilder
  ) {
    this.initForm();
  }

  ngOnInit() {
    this.username = this.authService.getUsername();
    this.isAdmin = this.authService.isAdmin();
    this.loadCategories();
  }

  initForm() {
    this.categoryForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      description: [''],
      imageUrl: ['']
    });
  }

  loadCategories() {
    this.loading = true;
    const categoryObservable = this.isAdmin
      ? this.categoryService.getAllCategoriesAdmin()
      : this.categoryService.getCategories();

    categoryObservable.subscribe({
      next: (categories) => {
        this.categories = categories;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading categories:', error);
        this.formError = 'Failed to load categories';
        this.loading = false;
      }
    });
  }

  selectCategory(category: Category) {
    this.selectedCategory = category;
    this.productCurrentPage = 1;
    this.loadProductsByCategory(category.id!);
  }

  loadProductsByCategory(categoryId: number) {
    this.loadingProducts = true;
    this.categoryProducts = [];

    this.categoryService.getProductsByCategory(categoryId).subscribe({
      next: (products) => {
        this.categoryProducts = products;
        this.loadingProducts = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des produits de la catégorie', err);
        this.loadingProducts = false;
      }
    });
  }

  viewProductDetail(productId: number) {
    if (productId) {
      this.router.navigate(['/product', productId]);
    }
  }

  get filteredCategories(): Category[] {
    if (!this.searchTerm) return this.categories;
    const term = this.searchTerm.toLowerCase();
    return this.categories.filter(c =>
      c.name.toLowerCase().includes(term) ||
      c.description?.toLowerCase().includes(term)
    );
  }

  get paginatedCategories(): Category[] {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return this.filteredCategories.slice(startIndex, startIndex + this.pageSize);
  }

  get paginatedCategoryProducts(): any[] {
    const startIndex = (this.productCurrentPage - 1) * this.productPageSize;
    return this.categoryProducts.slice(startIndex, startIndex + this.productPageSize);
  }

  onPageChange(page: number) {
    this.currentPage = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onProductPageChange(page: number) {
    this.productCurrentPage = page;
  }

  openForm(category?: Category) {
    if (!this.isAdmin) return;
    this.formError = '';
    this.formSuccess = '';
    this.editingCategory = category || null;
    this.showForm = true;
    this.selectedCategory = null;

    if (category) {
      this.categoryForm.patchValue(category);
      this.imagePreview = category.imageUrl || null;
    } else {
      this.categoryForm.reset();
      this.imagePreview = null;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  closeForm() {
    this.showForm = false;
    this.editingCategory = null;
    this.categoryForm.reset();
    this.imagePreview = null;
    this.imageFile = null;
  }

  onImageSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.imageFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreview = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  private extractErrorMessage(error: any, defaultMessage: string): string {
    if (error && error.error) {
      if (typeof error.error === 'string') {
        return error.error;
      } else if (typeof error.error === 'object' && error.error.message) {
        return error.error.message;
      }
    }
    return defaultMessage;
  }

  onSubmit() {
    if (!this.isAdmin || this.categoryForm.invalid) return;

    this.formError = '';
    this.formSuccess = '';
    this.formLoading = true;

    const formValue = this.categoryForm.value;
    const request: Category = {
      ...formValue,
      imageUrl: this.imagePreview || ''
    };

    if (this.editingCategory) {
      this.categoryService.updateCategory(this.editingCategory.id!, request).subscribe({
        next: () => {
          this.formSuccess = '✅ Category updated successfully!';
          this.formLoading = false;
          setTimeout(() => {
            this.closeForm();
            this.loadCategories();
          }, 1500);
        },
        error: (error) => {
          this.formError = this.extractErrorMessage(error, 'Error updating category');
          this.formLoading = false;
        }
      });
    } else {
      this.categoryService.createCategory(request).subscribe({
        next: () => {
          this.formSuccess = '✅ Category created successfully!';
          this.formLoading = false;
          setTimeout(() => {
            this.closeForm();
            this.loadCategories();
          }, 1500);
        },
        error: (error) => {
          this.formError = this.extractErrorMessage(error, 'Error creating category');
          this.formLoading = false;
        }
      });
    }
  }

  deleteCategory(category: Category) {
    if (!this.isAdmin) return;
    if (confirm(`Are you sure you want to delete "${category.name}"?`)) {
      this.categoryService.deleteCategory(category.id!).subscribe({
        next: () => {
          this.formSuccess = '✅ Category deleted successfully!';
          setTimeout(() => {
            this.loadCategories();
          }, 1000);
        },
        error: (error) => {
          this.formError = this.extractErrorMessage(error, 'Error deleting category');
        }
      });
    }
  }

  logout() {
    this.authService.logout();
  }

  goHome() {
    this.router.navigate(['/home']);
  }
}
