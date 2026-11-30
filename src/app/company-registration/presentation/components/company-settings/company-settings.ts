import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TranslatePipe } from '@ngx-translate/core';

import { IamStore } from '../../../../iam/application/iam.store';
import { Permissions } from '../../../../iam/domain/model/permission';
import { CompanyStore } from '../../../application/company.store';
import { isValidRuc } from '../../../domain/model/tax-id';

function rucValidator(control: AbstractControl): ValidationErrors | null {
  const value = (control.value as string | null) ?? '';
  return value === '' || isValidRuc(value) ? null : { ruc: true };
}

/**
 * Settings > Company (T25): legal data of the organization. The owner registers the RUC once
 * (the backend has no update endpoint); afterwards the data is shown read-only.
 */
@Component({
  selector: 'app-company-settings',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatProgressBarModule, TranslatePipe, DatePipe],
  templateUrl: './company-settings.html',
  styleUrl: './company-settings.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CompanySettings implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly iamStore = inject(IamStore);
  protected readonly companyStore = inject(CompanyStore);

  protected readonly form = this.fb.nonNullable.group({
    legalName: ['', [Validators.required, Validators.maxLength(150)]],
    taxId: ['', [Validators.required, Validators.pattern(/^\d{11}$/), rucValidator]],
    contactEmail: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    country: ['PE', [Validators.required, Validators.pattern(/^[A-Za-z]{2}$/)]]
  });

  protected readonly state = signal<'idle' | 'saving' | 'saved'>('idle');
  protected readonly errorKey = signal<string | null>(null);

  ngOnInit(): void {
    this.companyStore.loadMyCompany();
    this.form.patchValue({ contactEmail: this.iamStore.currentUser()?.email ?? '' });
  }

  protected canManage(): boolean {
    return this.iamStore.hasPermission(Permissions.SettingsManage);
  }

  protected async register(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.state.set('saving');
    this.errorKey.set(null);
    try {
      await this.companyStore.registerMyCompany({
        legalName: value.legalName.trim(),
        taxId: value.taxId.trim(),
        contactEmail: value.contactEmail.trim(),
        country: value.country.trim().toUpperCase()
      });
      this.state.set('saved');
    } catch (error: unknown) {
      this.state.set('idle');
      this.errorKey.set(this.toErrorKey(error));
    }
  }

  /** 400 = invalid data/RUC, 409 = RUC already used or company already registered. */
  private toErrorKey(error: unknown): string {
    const status = error instanceof HttpErrorResponse ? error.status : -1;
    if (status === 400) return 'settings.company.errors.invalid';
    if (status === 409) return 'settings.company.errors.conflict';
    if (status === 403) return 'settings.company.errors.forbidden';
    if (status === 0) return 'shared.http.unreachable';
    return 'shared.http.serverError';
  }
}
