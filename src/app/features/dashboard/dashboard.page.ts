import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngxs/store';
import { UIChart } from 'primeng/chart';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Select } from 'primeng/select';

import { RefreshFinanceData, SetDashboardCategoryFilter } from '../../core/state/finance.actions';
import { FinanceState } from '../../core/state/finance.state';
import { buildBalanceEvolutionChart } from '../../shared/chart/chart-builders';

@Component({
  selector: 'app-dashboard-page',
  imports: [Card, Button, CurrencyPipe, ProgressSpinner, UIChart, Select, FormsModule],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage {
  private readonly store = inject(Store);

  readonly categories = this.store.selectSignal(FinanceState.categories);
  readonly transactions = this.store.selectSignal(FinanceState.transactions);
  readonly dashboardCategoryId = this.store.selectSignal(FinanceState.dashboardCategoryId);

  readonly balance = this.store.selectSignal(FinanceState.balance);
  readonly monthlyIncome = this.store.selectSignal(FinanceState.monthlyIncome);
  readonly monthlyExpense = this.store.selectSignal(FinanceState.monthlyExpense);
  readonly loading = this.store.selectSignal(FinanceState.loading);

  readonly dashboardCategoryOptions = computed(() => [
    { label: 'Todas as categorias', value: null as number | null },
    ...this.categories().map((c) => ({ label: c.name, value: c.id as number | null })),
  ]);

  readonly txsForDashboard = computed(() => {
    const id = this.dashboardCategoryId();
    const txs = this.transactions();
    if (id === null) {
      return txs;
    }
    return txs.filter((t) => t.categoryId === id);
  });

  readonly balanceColor = computed(() =>
    this.balance() >= 0 ? 'var(--fin-positive)' : 'var(--fin-negative)',
  );

  readonly balanceCardStyleClass = computed(() =>
    this.balance() >= 0 ? 'kpi-card kpi-card--balance-positive' : 'kpi-card kpi-card--balance-negative',
  );

  readonly barPercents = computed(() => {
    const bal = Math.abs(this.balance());
    const inc = this.monthlyIncome();
    const exp = this.monthlyExpense();
    const max = Math.max(bal, inc, exp, 1);
    return {
      balance: Math.min(100, (bal / max) * 100),
      income: Math.min(100, (inc / max) * 100),
      expense: Math.min(100, (exp / max) * 100),
    };
  });

  readonly evolutionData = computed(() => {
    const { labels, values } = buildBalanceEvolutionChart(this.txsForDashboard());
    const last = Math.max(0, labels.length - 1);
    return {
      labels,
      datasets: [
        {
          label: 'Saldo acumulado',
          data: values,
          backgroundColor: labels.map((_, i) =>
            i === last ? 'rgba(37, 99, 235, 0.95)' : 'rgba(96, 165, 250, 0.55)',
          ),
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    };
  });

  readonly evolutionOptions = computed(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: { parsed: { y: number | null } }) => {
            const v = ctx.parsed.y ?? 0;
            return ` Saldo: ${v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`;
          },
        },
      },
    },
    scales: {
      x: {
        ticks: { color: '#94a3b8' },
        grid: { color: 'rgba(148, 163, 184, 0.12)' },
      },
      y: {
        ticks: { color: '#94a3b8' },
        grid: { color: 'rgba(148, 163, 184, 0.12)' },
      },
    },
  }));

  refresh(): void {
    this.store.dispatch(new RefreshFinanceData());
  }

  onDashboardCategoryChange(value: number | null): void {
    this.store.dispatch(new SetDashboardCategoryFilter(value));
  }
}
