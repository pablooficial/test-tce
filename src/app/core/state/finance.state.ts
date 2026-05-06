import { inject, Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { firstValueFrom, timer } from 'rxjs';

import type { Category } from '../models/category.model';
import type { Transaction } from '../models/transaction.model';
import type { TransactionHistory } from '../models/transaction-history.model';
import { FinanceGateway } from '../data/finance-gateway.service';
import {
  AddTransaction,
  DeleteTransaction,
  HydrateFinance,
  PatchTransactionListFilters,
  RefreshFinanceData,
  SetDashboardCategoryFilter,
  type TransactionListFilters,
} from './finance.actions';

function signed(t: Transaction): number {
  return t.type === 'entrada' ? t.amount : -t.amount;
}

function transactionsForDashboard(state: FinanceStateModel): Transaction[] {
  if (state.dashboardCategoryId === null) {
    return state.transactions;
  }
  return state.transactions.filter((t) => t.categoryId === state.dashboardCategoryId);
}

function applyListFilters(transactions: Transaction[], f: TransactionListFilters): Transaction[] {
  let rows = transactions;
  if (f.categoryId !== null) {
    rows = rows.filter((t) => t.categoryId === f.categoryId);
  }
  if (f.typeFilter !== 'all') {
    rows = rows.filter((t) => t.type === f.typeFilter);
  }
  const q = f.searchText.trim().toLowerCase();
  if (q.length > 0) {
    rows = rows.filter((t) => t.description.toLowerCase().includes(q));
  }
  return rows;
}

export interface FinanceStateModel {
  categories: Category[];
  transactions: Transaction[];
  transactionHistories: TransactionHistory[];
  loading: boolean;
  dashboardCategoryId: number | null;
  listFilters: TransactionListFilters;
}

const defaultListFilters: TransactionListFilters = {
  categoryId: null,
  searchText: '',
  typeFilter: 'all',
};

const defaults: FinanceStateModel = {
  categories: [],
  transactions: [],
  transactionHistories: [],
  loading: false,
  dashboardCategoryId: null,
  listFilters: { ...defaultListFilters },
};

@State<FinanceStateModel>({
  name: 'finance',
  defaults,
})
@Injectable()
export class FinanceState {
  private readonly gateway = inject(FinanceGateway);

  @Selector()
  static categories(state: FinanceStateModel): Category[] {
    return state.categories;
  }

  @Selector()
  static transactions(state: FinanceStateModel): Transaction[] {
    return state.transactions;
  }

  @Selector()
  static transactionHistories(state: FinanceStateModel): TransactionHistory[] {
    return state.transactionHistories;
  }

  @Selector()
  static loading(state: FinanceStateModel): boolean {
    return state.loading;
  }

  @Selector()
  static dashboardCategoryId(state: FinanceStateModel): number | null {
    return state.dashboardCategoryId;
  }

  @Selector()
  static listFilters(state: FinanceStateModel): TransactionListFilters {
    return state.listFilters;
  }

  @Selector()
  static filteredTransactions(state: FinanceStateModel): Transaction[] {
    return applyListFilters(state.transactions, state.listFilters);
  }

  @Selector()
  static balance(state: FinanceStateModel): number {
    return transactionsForDashboard(state).reduce((sum, t) => sum + signed(t), 0);
  }

  @Selector()
  static monthlyIncome(state: FinanceStateModel): number {
    const now = new Date();
    return transactionsForDashboard(state)
      .filter(
        (t) =>
          t.type === 'entrada' &&
          t.date.getMonth() === now.getMonth() &&
          t.date.getFullYear() === now.getFullYear(),
      )
      .reduce((sum, t) => sum + t.amount, 0);
  }

  @Selector()
  static monthlyExpense(state: FinanceStateModel): number {
    const now = new Date();
    return transactionsForDashboard(state)
      .filter(
        (t) =>
          t.type === 'saida' &&
          t.date.getMonth() === now.getMonth() &&
          t.date.getFullYear() === now.getFullYear(),
      )
      .reduce((sum, t) => sum + t.amount, 0);
  }

  @Action(HydrateFinance)
  hydrate(ctx: StateContext<FinanceStateModel>) {
    ctx.patchState({
      categories: this.gateway.getCategories(),
      transactions: this.gateway.listTransactions(),
      transactionHistories: this.gateway.listHistories(),
      loading: false,
    });
  }

  @Action(RefreshFinanceData)
  async refresh(ctx: StateContext<FinanceStateModel>) {
    ctx.patchState({ loading: true });
    await firstValueFrom(timer(350));
    ctx.patchState({
      categories: this.gateway.getCategories(),
      transactions: this.gateway.listTransactions(),
      transactionHistories: this.gateway.listHistories(),
      loading: false,
    });
  }

  @Action(AddTransaction)
  add(ctx: StateContext<FinanceStateModel>, action: AddTransaction) {
    this.gateway.createTransaction(action.payload);
    ctx.patchState({
      transactions: this.gateway.listTransactions(),
      transactionHistories: this.gateway.listHistories(),
    });
  }

  @Action(DeleteTransaction)
  delete(ctx: StateContext<FinanceStateModel>, action: DeleteTransaction) {
    this.gateway.deleteTransaction(action.id);
    ctx.patchState({
      transactions: this.gateway.listTransactions(),
      transactionHistories: this.gateway.listHistories(),
    });
  }

  @Action(SetDashboardCategoryFilter)
  setDashboardCategory(ctx: StateContext<FinanceStateModel>, action: SetDashboardCategoryFilter) {
    ctx.patchState({ dashboardCategoryId: action.categoryId });
  }

  @Action(PatchTransactionListFilters)
  patchListFilters(ctx: StateContext<FinanceStateModel>, action: PatchTransactionListFilters) {
    const cur = ctx.getState().listFilters;
    ctx.patchState({
      listFilters: { ...cur, ...action.patch },
    });
  }
}
