import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ProductService, ProductAdminResponse, ProductRequest, ProductType } from '../../../services/product.service';
import { CategoryService, Category } from '../../../services/category.service';
import { AuthService } from '../../../services/auth.service';
import { Router } from '@angular/router';
import { PaginationComponent } from '../../shared/pagination/pagination.component';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, PaginationComponent],
  templateUrl: './admin-products.component.html',
  styleUrls: ['./admin-products.component.css']
})
export class AdminProductsComponent implements OnInit {
  products: ProductAdminResponse[] = [];
  categories: Category[] = [];
  loading = true;
  username: string | null = null;
  showForm = false;
  editingProduct: ProductAdminResponse | null = null;
  productForm!: FormGroup;
  formLoading = false;
  showAlert = false;
  alertMessage = '';
  alertType: 'success' | 'danger' = 'success';
  alertIcon = 'fas fa-check-circle';
  searchTerm = '';
  imagePreview: string | null = null;
  imageFile: File | null = null;
  currentPage = 1;
  pageSize = 10;

  ProductTypes = Object.values(ProductType);

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private authService: AuthService,
    public router: Router,
    private fb: FormBuilder
  ) {
    this.initForm();
  }

  ngOnInit() {
    this.username = this.authService.getUsername();
    this.loadCategories();
    this.loadProducts();
  }

  triggerAlert(message: string, type: 'success' | 'danger') {
    this.alertMessage = message;
    this.alertType = type;
    this.alertIcon = type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';
    this.showAlert = true;
    setTimeout(() => {
      this.showAlert = false;
    }, 4000);
  }

 generateUniqueSku(type: ProductType): string {
    const prefix = type === ProductType.SOFTWARE ? 'HT-SW' : 'HT-HW';
    const randomPart = Math.random().toString(36).substring(2, 7).toUpperCase();
    const timestampPart = Date.now().toString().slice(-4);
    return `${prefix}-${timestampPart}-${randomPart}`;
  }

  initForm() {
    this.productForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: [''],
      price: [null, [Validators.required, Validators.min(0.01)]],
      oldPrice: [null],
      stock: [0, [Validators.required, Validators.min(0)]],
      sku: ['', [Validators.required]], // Automatique et requis
      imageUrl: [null],
      brand: [''],
      categoryId: [null, [Validators.required]],

      type: [ProductType.HARDWARE, [Validators.required]],
      videoDemoUrl: [''],
      hasTrialVersion: [false]
    });

   this.productForm.get('type')?.valueChanges.subscribe((type) => {
      if (!type) return;

      const stockControl = this.productForm.get('stock');
      const brandControl = this.productForm.get('brand');
      const categoryControl = this.productForm.get('categoryId');
      const videoControl = this.productForm.get('videoDemoUrl');
      const hasTrialControl = this.productForm.get('hasTrialVersion');
      const skuControl = this.productForm.get('sku');

     if (!this.editingProduct) {
        skuControl?.setValue(this.generateUniqueSku(type), { emitEvent: false });
      }

      if (type === ProductType.SOFTWARE) {
        stockControl?.clearValidators();
        stockControl?.setValue(0, { emitEvent: false });
        brandControl?.setValue('', { emitEvent: false });

        categoryControl?.clearValidators();
        categoryControl?.setValue(null, { emitEvent: false });
        categoryControl?.disable({ emitEvent: false });
      } else {
        stockControl?.setValidators([Validators.required, Validators.min(0)]);
        categoryControl?.setValidators([Validators.required]);
        categoryControl?.enable({ emitEvent: false });

        videoControl?.setValue('', { emitEvent: false });
        hasTrialControl?.setValue(false, { emitEvent: false });
      }

      stockControl?.updateValueAndValidity({ emitEvent: false });
      categoryControl?.updateValueAndValidity({ emitEvent: false });
    });
  }

  loadProducts() {
    this.loading = true;
    this.productService.getAllProductsAdmin().subscribe({
      next: (products) => {
        this.products = products;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading products:', error);
        this.triggerAlert('Échec du chargement des produits.', 'danger');
        this.loading = false;
      }
    });
  }

  loadCategories() {
    this.categoryService.getAllCategoriesAdmin().subscribe({
      next: (categories) => {
        this.categories = categories;
      },
      error: (error) => {
        console.error('Error loading categories:', error);
        this.triggerAlert('Échec du chargement des catégories.', 'danger');
      }
    });
  }

  getCategoryName(categoryId: number | null | undefined): string {
    if (!categoryId) return 'Sans catégorie';
    const category = this.categories.find(c => c.id === categoryId);
    return category ? category.name : 'Inconnue';
  }

  get filteredProducts(): ProductAdminResponse[] {
    if (!this.searchTerm) return this.products;
    const term = this.searchTerm.toLowerCase();
    return this.products.filter(p =>
      p.name.toLowerCase().includes(term) ||
      p.description?.toLowerCase().includes(term) ||
      p.sku.toLowerCase().includes(term) ||
      p.brand?.toLowerCase().includes(term) ||
      p.type.toLowerCase().includes(term)
    );
  }

  get paginatedProducts(): ProductAdminResponse[] {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return this.filteredProducts.slice(startIndex, startIndex + this.pageSize);
  }

  onPageChange(page: number) {
    this.currentPage = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  openForm(product?: ProductAdminResponse) {
    this.editingProduct = product || null;
    this.showForm = true;

    if (product) {
      if (product.type === ProductType.SOFTWARE) {
        this.productForm.get('categoryId')?.disable({ emitEvent: false });
      } else {
        this.productForm.get('categoryId')?.enable({ emitEvent: false });
      }

      this.productForm.patchValue({
        name: product.name,
        description: product.description,
        price: product.price,
        oldPrice: product.oldPrice,
        stock: product.stock,
        sku: product.sku,
        brand: product.brand,
        categoryId: product.categoryId,
        type: product.type || ProductType.HARDWARE,
        videoDemoUrl: product.videoDemoUrl || '',
        hasTrialVersion: product.hasTrialVersion || false
      });
      this.imagePreview = product.imageUrl || null;
    } else {
      this.productForm.get('categoryId')?.enable({ emitEvent: false });

      const initialType = ProductType.HARDWARE;
      this.productForm.reset({
        name: '',
        description: '',
        price: null,
        oldPrice: null,
        stock: 0,
        sku: this.generateUniqueSku(initialType),
        imageUrl: null,
        brand: '',
        categoryId: null,
        type: initialType,
        videoDemoUrl: '',
        hasTrialVersion: false
      });
      this.imagePreview = null;
    }

    this.productForm.updateValueAndValidity();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  closeForm() {
    this.showForm = false;
    this.editingProduct = null;
    this.productForm.get('categoryId')?.enable({ emitEvent: false });
    this.productForm.reset({
      stock: 0,
      type: ProductType.HARDWARE,
      hasTrialVersion: false,
      categoryId: null
    });
    this.imagePreview = null;
    this.imageFile = null;
  }

  onImageSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        this.triggerAlert('L\'image sélectionnée dépasse la taille maximale autorisée (2Mo).', 'danger');
        return;
      }
      this.imageFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreview = e.target.result;
        this.triggerAlert('Image chargée avec succès.', 'success');
      };
      reader.readAsDataURL(file);
    }
  }

  onSubmit() {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      this.triggerAlert('Veuillez remplir correctement tous les champs obligatoires.', 'danger');
      return;
    }

    if (!this.imagePreview) {
      this.triggerAlert('Veuillez ajouter une image pour le produit.', 'danger');
      return;
    }

    this.formLoading = true;
    const formValue = this.productForm.getRawValue();
    const isSoftware = formValue.type === ProductType.SOFTWARE;

    const request: ProductRequest = {
      name: formValue.name,
      description: formValue.description,
      price: parseFloat(formValue.price),
      oldPrice: formValue.oldPrice ? parseFloat(formValue.oldPrice) : undefined,
      stock: isSoftware ? 0 : parseInt(formValue.stock, 10),
      sku: formValue.sku,
      imageUrl: this.imagePreview || '',
      brand: isSoftware ? undefined : formValue.brand,
      categoryId: formValue.categoryId ? parseInt(formValue.categoryId, 10) : undefined!,

      type: isSoftware ? ProductType.SOFTWARE : ProductType.HARDWARE,
      videoDemoUrl: isSoftware ? formValue.videoDemoUrl : undefined,
      hasTrialVersion: isSoftware ? formValue.hasTrialVersion : false
    };

    if (this.editingProduct) {
      this.productService.updateProduct(this.editingProduct.id!, request).subscribe({
        next: () => {
          this.formLoading = false;
          this.closeForm();
          this.loadProducts();
          this.triggerAlert('Produit mis à jour avec succès !', 'success');
        },
        error: (error) => {
          this.formLoading = false;
          console.error('Error updating product:', error);
          this.triggerAlert(error.error?.message || 'Erreur lors de la mise à jour du produit', 'danger');
        }
      });
    } else {
      this.productService.createProduct(request).subscribe({
        next: () => {
          this.formLoading = false;
          this.closeForm();
          this.loadProducts();
          this.triggerAlert('Produit créé avec succès !', 'success');
        },
        error: (error) => {
          this.formLoading = false;
          console.error('Error creating product:', error);
          this.triggerAlert(error.error?.message || 'Erreur lors de la création du produit', 'danger');
        }
      });
    }
  }

  deleteProduct(product: ProductAdminResponse) {
    if (confirm(`Êtes-vous sûr de vouloir supprimer "${product.name}" ?`)) {
      this.productService.deleteProduct(product.id!).subscribe({
        next: () => {
          this.loadProducts();
          this.triggerAlert('Produit supprimé avec succès !', 'success');
        },
        error: (error) => {
          console.error('Error deleting product:', error);
          this.triggerAlert(error.error?.message || 'Erreur lors de la suppression du produit', 'danger');
        }
      });
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
