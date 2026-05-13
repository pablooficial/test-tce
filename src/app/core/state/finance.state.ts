import { inject, Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { firstValueFrom, timer } from 'rxjs';

import type { Category } from '../models/category.model';
import type { ScheduledTransaction } from '../models/scheduled-transaction.model';
import type { Transaction } from '../models/transaction.model';
import type { TransactionHistory } from '../models/transaction-history.model';
import type { User } from '../models/user.model';
import { FinanceGateway } from '../data/finance-gateway.service';
import {
  AddCategory,
  AddScheduledTransaction,
  AddTransaction,
  DeleteCategory,
  DeleteScheduledTransaction,
  DeleteTransaction,
  HydrateFinance,
  PatchTransactionListFilters,
  RefreshFinanceData,
  SetDashboardCategoryFilter,
  UpdateCategory,
  UpdateScheduledTransaction,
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
  user: User;
  categories: Category[];
  transactions: Transaction[];
  transactionHistories: TransactionHistory[];
  scheduledTransactions: ScheduledTransaction[];
  loading: boolean;
  dashboardCategoryId: number | null;
  listFilters: TransactionListFilters;
}

const defaultListFilters: TransactionListFilters = {
  categoryId: null,
  searchText: '',
  typeFilter: 'all',
};

const placeholderUser: User = { id: 0, name: '—', initials: '—' };

const defaults: FinanceStateModel = {
  user: placeholderUser,
  categories: [],
  transactions: [],
  transactionHistories: [],
  scheduledTransactions: [],
  loading: false,
  dashboardCategoryId: null,
  listFilters: { ...defaultListFilters },
};

function snapshotFromGateway(gateway: FinanceGateway): Pick<
  FinanceStateModel,
  'user' | 'categories' | 'transactions' | 'transactionHistories' | 'scheduledTransactions'
> {
  return {
    user: gateway.getCurrentUser(),
    categories: gateway.getCategories(),
    transactions: gateway.listTransactions(),
    transactionHistories: gateway.listHistories(),
    scheduledTransactions: gateway.listScheduledTransactions(),
  };
}

@State<FinanceStateModel>({
  name: 'finance',
  defaults,
})
@Injectable()
export class FinanceState {
  private readonly gateway = inject(FinanceGateway);

  @Selector()
  static user(state: FinanceStateModel): User {
    return state.user;
  }

  @Selector()
  static categories(state: FinanceStateModel): Category[] {
    return state.categories;
  }

  @Selector()
  static favoriteCategories(state: FinanceStateModel): Category[] {
    return state.categories.filter((c) => c.favorite).sort((a, b) => a.name.localeCompare(b.name));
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
  static scheduledTransactions(state: FinanceStateModel): ScheduledTransaction[] {
    return state.scheduledTransactions;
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
      ...snapshotFromGateway(this.gateway),
      loading: false,
    });
  }

  @Action(RefreshFinanceData)
  async refresh(ctx: StateContext<FinanceStateModel>) {
    ctx.patchState({ loading: true });
    await firstValueFrom(timer(350));
    ctx.patchState({
      ...snapshotFromGateway(this.gateway),
      loading: false,
    });
  }

  @Action(AddTransaction)
  add(ctx: StateContext<FinanceStateModel>, action: AddTransaction) {
    this.gateway.createTransaction(action.payload);
    ctx.patchState(snapshotFromGateway(this.gateway));
  }

  @Action(DeleteTransaction)
  delete(ctx: StateContext<FinanceStateModel>, action: DeleteTransaction) {
    this.gateway.deleteTransaction(action.id);
    ctx.patchState(snapshotFromGateway(this.gateway));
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

  @Action(AddCategory)
  addCategory(ctx: StateContext<FinanceStateModel>, action: AddCategory) {
    this.gateway.createCategory(action.payload);
    ctx.patchState(snapshotFromGateway(this.gateway));
  }

  @Action(UpdateCategory)
  updateCategory(ctx: StateContext<FinanceStateModel>, action: UpdateCategory) {
    this.gateway.updateCategory(action.payload);
    ctx.patchState(snapshotFromGateway(this.gateway));
  }

  @Action(DeleteCategory)
  deleteCategory(ctx: StateContext<FinanceStateModel>, action: DeleteCategory) {
    this.gateway.deleteCategory(action.id);
    ctx.patchState(snapshotFromGateway(this.gateway));
  }

  @Action(AddScheduledTransaction)
  addScheduled(ctx: StateContext<FinanceStateModel>, action: AddScheduledTransaction) {
    this.gateway.createScheduledTransaction(action.payload);
    ctx.patchState(snapshotFromGateway(this.gateway));
  }

  @Action(UpdateScheduledTransaction)
  updateScheduled(ctx: StateContext<FinanceStateModel>, action: UpdateScheduledTransaction) {
    this.gateway.updateScheduledTransaction(action.payload);
    ctx.patchState(snapshotFromGateway(this.gateway));
  }

  @Action(DeleteScheduledTransaction)
  deleteScheduled(ctx: StateContext<FinanceStateModel>, action: DeleteScheduledTransaction) {
    this.gateway.deleteScheduledTransaction(action.id);
    ctx.patchState(snapshotFromGateway(this.gateway));
  }
}
