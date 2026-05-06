import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Dialog } from 'primeng/dialog';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';

import type { Transaction } from '../../core/models/transaction.model';
import {
  AddTransaction,
  PatchTransactionListFilters,
  type TransactionListFilters,
} from '../../core/state/finance.actions';
import { FinanceState } from '../../core/state/finance.state';
import { formatTransactionType } from '../../shared/format/transaction-labels';

@Component({
  selector: 'app-transactions-page',
  imports: [
    TableModule,
    Button,
    Dialog,
    ReactiveFormsModule,
    FormsModule,
    InputText,
    InputNumber,
    Select,
    DatePicker,
    Tag,
    DatePipe,
  ],
  templateUrl: './transactions.page.html',
  styleUrl: './transactions.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionsPage {
  private readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly messageService = inject(MessageService);

  readonly filteredTransactions = this.store.selectSignal(FinanceState.filteredTransactions);
  readonly categories = this.store.selectSignal(FinanceState.categories);
  readonly listFilters = this.store.selectSignal(FinanceState.listFilters);

  readonly dialogOpen = signal(false);

  readonly categoryOptions = computed(() =>
    this.categories().map((c) => ({ label: c.name, value: c.id })),
  );

  readonly sidebarCategories = computed(() => [
    { label: 'Todas', id: null as number | null },
    ...this.categories().map((c) => ({ label: c.name, id: c.id as number | null })),
  ]);

  readonly typeFilterOptions = [
    { label: 'Todos os tipos', value: 'all' as const },
    { label: 'Entrada', value: 'entrada' as const },
    { label: 'Saída', value: 'saida' as const },
  ];

  readonly typeOptions = [
    { label: 'Entrada', value: 'entrada' as const },
    { label: 'Saída', value: 'saida' as const },
  ];

  readonly form = this.fb.nonNullable.group({
    description: ['', [Validators.required]],
    amount: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
    type: this.fb.nonNullable.control<'entrada' | 'saida'>('entrada', [Validators.required]),
    categoryId: this.fb.control<number | null>(null, [Validators.required]),
    date: this.fb.nonNullable.control<Date>(new Date(), [Validators.required]),
  });

  categoryName(id: number): string {
    return this.categories().find((c) => c.id === id)?.name ?? '—';
  }

  formatMoney(amount: number): string {
    return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  selectSidebarCategory(id: number | null): void {
    this.store.dispatch(new PatchTransactionListFilters({ categoryId: id }));
  }

  isSidebarActive(id: number | null): boolean {
    return this.listFilters().categoryId === id;
  }

  onSearchChange(text: string): void {
    this.store.dispatch(new PatchTransactionListFilters({ searchText: text }));
  }

  onTypeFilterChange(value: TransactionListFilters['typeFilter']): void {
    this.store.dispatch(new PatchTransactionListFilters({ typeFilter: value }));
  }

  openNew(): void {
    this.form.reset({
      description: '',
      amount: null,
      type: 'entrada',
      categoryId: null,
      date: new Date(),
    });
    this.dialogOpen.set(true);
  }

  closeDialog(): void {
    this.dialogOpen.set(false);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const payload: Omit<Transaction, 'id'> = {
      description: v.description,
      amount: v.amount as number,
      type: v.type,
      categoryId: v.categoryId as number,
      date: v.date instanceof Date ? v.date : new Date(v.date),
    };

    this.store.dispatch(new AddTransaction(payload));
    this.messageService.add({
      severity: 'success',
      summary: 'Transação criada',
      detail: 'O lançamento foi salvo com sucesso.',
    });
    this.dialogOpen.set(false);
  }

  goToDetail(row: Transaction): void {
    void this.router.navigate(['/transactions', row.id]);
  }

  categorySeverity(): 'secondary' | 'info' {
    return 'secondary';
  }

  tagSeverity(type: Transaction['type']): 'success' | 'danger' {
    return type === 'entrada' ? 'success' : 'danger';
  }

  tagLabel(type: Transaction['type']): string {
    return formatTransactionType(type);
  }
}
