import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { MessageService } from 'primeng/api';
import { UIChart } from 'primeng/chart';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { Dialog } from 'primeng/dialog';
import { Tag } from 'primeng/tag';
import { map } from 'rxjs';

import { DeleteTransaction } from '../../core/state/finance.actions';
import { FinanceState } from '../../core/state/finance.state';
import { buildCategoryDetailComparison } from '../../shared/chart/chart-builders';
import { formatTransactionType } from '../../shared/format/transaction-labels';

@Component({
  selector: 'app-transaction-detail-page',
  imports: [Card, Button, Tag, CurrencyPipe, DatePipe, UIChart, Dialog],
  templateUrl: './transaction-detail.page.html',
  styleUrl: './transaction-detail.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(Store);
  private readonly messageService = inject(MessageService);

  private readonly id = toSignal(
    this.route.paramMap.pipe(map((p) => Number(p.get('id')))),
    { initialValue: Number.NaN },
  );

  readonly transactions = this.store.selectSignal(FinanceState.transactions);
  readonly categories = this.store.selectSignal(FinanceState.categories);
  readonly allHistories = this.store.selectSignal(FinanceState.transactionHistories);

  readonly transaction = computed(() => {
    const tid = this.id();
    if (Number.isNaN(tid)) {
      return undefined;
    }
    return this.transactions().find((t) => t.id === tid);
  });

  readonly histories = computed(() => {
    const tid = this.id();
    if (Number.isNaN(tid)) {
      return [];
    }
    return this.allHistories()
      .filter((h) => h.transactionId === tid)
      .sort((a, b) => b.changeDate.getTime() - a.changeDate.getTime());
  });

  readonly categoryName = computed(() => {
    const t = this.transaction();
    if (!t) {
      return '—';
    }
    return this.categories().find((c) => c.id === t.categoryId)?.name ?? '—';
  });

  /**
   * Dados do gráfico: recalculados a partir do NGXS sempre que `transactions` ou a transação atual mudam.
   * Série 1 = saldo líquido acumulado por categoria; Série 2 = valor desta transação (com sinal) na categoria.
   */
  readonly categoryChartData = computed(() => {
    const tx = this.transaction();
    if (!tx) {
      return null;
    }
    const orderedCats = [...this.categories()].sort((a, b) => a.id - b.id);
    const { labels, categoryNet, transactionSigned } = buildCategoryDetailComparison(
      this.transactions(),
      this.categories(),
      tx,
    );

    const categoryBg = orderedCats.map((c) =>
      c.id === tx.categoryId
        ? 'rgba(96, 165, 250, 0.72)'
        : 'rgba(71, 85, 105, 0.38)',
    );

    const transactionBg = transactionSigned.map((v) => {
      if (v === 0) {
        return 'rgba(0, 0, 0, 0)';
      }
      return tx.type === 'entrada' ? 'rgba(34, 197, 94, 0.9)' : 'rgba(239, 68, 68, 0.9)';
    });

    return {
      labels,
      datasets: [
        {
          label: 'Saldo líquido na categoria',
          data: categoryNet,
          backgroundColor: categoryBg,
          borderRadius: 6,
          borderSkipped: false,
        },
        {
          label: 'Esta transação',
          data: transactionSigned,
          backgroundColor: transactionBg,
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    };
  });

  /** Texto explicativo com números reativos alinhados ao gráfico. */
  readonly chartInsight = computed(() => {
    const tx = this.transaction();
    if (!tx) {
      return null;
    }
    const orderedCats = [...this.categories()].sort((a, b) => a.id - b.id);
    const { categoryNet, transactionSigned } = buildCategoryDetailComparison(
      this.transactions(),
      this.categories(),
      tx,
    );
    const idx = orderedCats.findIndex((c) => c.id === tx.categoryId);
    const netAtCategory = idx >= 0 ? categoryNet[idx] : 0;
    const thisSigned = idx >= 0 ? transactionSigned[idx] : 0;
    let shareHint: string | null = null;
    if (netAtCategory !== 0 && thisSigned !== 0) {
      const ratio = (Math.abs(thisSigned) / Math.abs(netAtCategory)) * 100;
      if (Number.isFinite(ratio) && ratio <= 100) {
        shareHint = `Esta transação representa cerca de ${ratio.toFixed(1)}% do saldo líquido desta categoria.`;
      }
    }
    return {
      netAtCategory,
      thisSigned,
      shareHint,
    };
  });

  readonly categoryChartOptions = computed(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: {
          color: '#94a3b8',
          usePointStyle: true,
          padding: 16,
        },
      },
      tooltip: {
        callbacks: {
          label: (ctx: {
            datasetIndex?: number;
            parsed: { y: number | null };
            dataset: { label?: string };
          }) => {
            const v = ctx.parsed.y ?? 0;
            const dsLabel = ctx.dataset?.label ?? '';
            const formatted = v.toLocaleString('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            });
            return ` ${dsLabel}: ${formatted}`;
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
        ticks: {
          color: '#94a3b8',
          callback: (value: string | number) =>
            Number(value).toLocaleString('pt-BR', {
              style: 'currency',
              currency: 'BRL',
              maximumFractionDigits: 0,
            }),
        },
        grid: { color: 'rgba(148, 163, 184, 0.12)' },
      },
    },
  }));

  readonly deleteDialogVisible = signal(false);

  back(): void {
    void this.router.navigate(['/transactions']);
  }

  tagSeverity(): 'success' | 'danger' {
    const t = this.transaction();
    return t?.type === 'entrada' ? 'success' : 'danger';
  }

  tagLabel(): string {
    const t = this.transaction();
    return t ? formatTransactionType(t.type) : '';
  }

  openDeleteDialog(): void {
    this.deleteDialogVisible.set(true);
  }

  cancelDelete(): void {
    this.deleteDialogVisible.set(false);
  }

  executeDelete(): void {
    const tx = this.transaction();
    if (!tx) {
      return;
    }
    this.store.dispatch(new DeleteTransaction(tx.id));
    this.messageService.add({
      severity: 'success',
      summary: 'Transação removida',
      detail: 'O lançamento foi excluído.',
    });
    this.deleteDialogVisible.set(false);
    void this.router.navigate(['/transactions']);
  }
}
