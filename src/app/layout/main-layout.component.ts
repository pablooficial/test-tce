import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Store } from '@ngxs/store';
import { Button } from 'primeng/button';
import { ToastModule } from 'primeng/toast';

import { HydrateFinance, RefreshFinanceData } from '../core/state/finance.actions';
import { FinanceState } from '../core/state/finance.state';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ToastModule, Button],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MainLayoutComponent {
  private readonly store = inject(Store);

  readonly user = this.store.selectSignal(FinanceState.user);
  readonly loading = this.store.selectSignal(FinanceState.loading);

  constructor() {
    this.store.dispatch(new HydrateFinance());
  }

  refreshAll(): void {
    this.store.dispatch(new RefreshFinanceData());
  }
}