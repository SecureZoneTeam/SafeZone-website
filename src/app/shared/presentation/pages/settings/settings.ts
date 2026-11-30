import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { IamStore } from '../../../../iam/application/iam.store';
import { Permissions } from '../../../../iam/domain/model/permission';
import { ProfileSettings } from '../../../../iam/presentation/components/profile-settings/profile-settings';
import { SubscriptionSettings } from '../../../../subscription-management/presentation/components/subscription-settings/subscription-settings';
import { CompanySettings } from '../../../../company-registration/presentation/components/company-settings/company-settings';

type SettingsSection = 'profile' | 'company' | 'subscription';

/**
 * Settings: the profile of the signed-in user, the legal data (RUC) of the organization and,
 * for the owner, the subscription and its invoices.
 */
@Component({
  selector: 'app-settings',
  imports: [TranslatePipe, ProfileSettings, CompanySettings, SubscriptionSettings],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Settings {
  private readonly router = inject(Router);
  protected readonly iamStore = inject(IamStore);

  /** Query parameter ?section=subscription (bound by withComponentInputBinding). */
  readonly section = input<string | undefined>();

  protected current(): SettingsSection {
    if (this.section() === 'subscription' && this.canSeeSubscription()) return 'subscription';
    if (this.section() === 'company' && this.canSeeCompany()) return 'company';
    return 'profile';
  }

  protected canSeeCompany(): boolean {
    return this.iamStore.hasPermission(Permissions.SettingsView);
  }

  protected canSeeSubscription(): boolean {
    return this.iamStore.hasPermission(Permissions.SubscriptionsView);
  }

  protected open(section: SettingsSection): void {
    void this.router.navigate([], { queryParams: { section }, queryParamsHandling: 'merge' });
  }
}
