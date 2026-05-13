import { Injectable } from '@angular/core';

import type {
  FinancePort,
  UpdateCategoryPayload,
  UpdateScheduledPayload,
} from '../domain/ports/finance.port';
import type { Category } from '../models/category.model';
import type { ScheduledTransaction } from '../models/scheduled-transaction.model';
import type { Transaction } from '../models/transaction.model';
import type { TransactionHistory } from '../models/transaction-history.model';
import type { User } from '../models/user.model';

const USER_ID = 1;

const CURRENT_USER: User = {
  id: USER_ID,
  name: 'João Demo',
  initials: 'JD',
};

function cloneTransaction(t: Transaction): Transaction {
  return {
    ...t,
    date: new Date(t.date),
  };
}

function cloneHistory(h: TransactionHistory): TransactionHistory {
  return {
    ...h,
    changeDate: new Date(h.changeDate),
  };
}

function cloneScheduled(s: ScheduledTransaction): ScheduledTransaction {
  return {
    ...s,
    scheduledDate: new Date(s.scheduledDate),
  };
}

function cloneCategory(c: Category): Category {
  return { ...c };
}

/** Persistência em memória — substituível por HTTP sem alterar o estado NGXS. */
@Injectable({ providedIn: 'root' })
export class FinanceGateway implements FinancePort {
  private nextTxId = 100;
  private nextHistoryId = 50;
  private nextCatId = 20;
  private nextScheduledId = 10;

  private categories: Category[] = [
    {
      id: 1,
      userId: USER_ID,
      name: 'Salário',
      favorite: true,
      color: '#22c55e',
      icon: 'pi pi-wallet',
    },
    {
      id: 2,
      userId: USER_ID,
      name: 'Freelance',
      favorite: true,
      color: '#38bdf8',
      icon: 'pi pi-briefcase',
    },
    {
      id: 3,
      userId: USER_ID,
      name: 'Moradia',
      favorite: false,
      color: '#f97316',
      icon: 'pi pi-home',
    },
    {
      id: 4,
      userId: USER_ID,
      name: 'Alimentação',
      favorite: true,
      color: '#ec4899',
      icon: 'pi pi-shopping-cart',
    },
    {
      id: 5,
      userId: USER_ID,
      name: 'Transporte',
      favorite: false,
      color: '#a855f7',
      icon: 'pi pi-car',
    },
    {
      id: 6,
      userId: USER_ID,
      name: 'Investimentos',
      favorite: true,
      color: '#14b8a6',
      icon: 'pi pi-chart-line',
    },
  ];

  private rows: Transaction[] = [
    {
      id: 1,
      userId: USER_ID,
      description: 'Salário mensal',
      amount: 8500,
      type: 'entrada',
      categoryId: 1,
      date: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    },
    {
      id: 2,
      userId: USER_ID,
      description: 'Projeto web — cliente A',
      amount: 3200,
      type: 'entrada',
      categoryId: 2,
      date: new Date(new Date().getFullYear(), new Date().getMonth(), 8),
    },
    {
      id: 3,
      userId: USER_ID,
      description: 'Aluguel',
      amount: 2200,
      type: 'saida',
      categoryId: 3,
      date: new Date(new Date().getFullYear(), new Date().getMonth(), 5),
    },
    {
      id: 4,
      userId: USER_ID,
      description: 'Supermercado',
      amount: 890.5,
      type: 'saida',
      categoryId: 4,
      date: new Date(new Date().getFullYear(), new Date().getMonth(), 12),
    },
    {
      id: 5,
      userId: USER_ID,
      description: 'Combustível',
      amount: 420,
      type: 'saida',
      categoryId: 5,
      date: new Date(new Date().getFullYear(), new Date().getMonth(), 14),
    },
    {
      id: 6,
      userId: USER_ID,
      description: 'Aporte fundo emergência',
      amount: 1500,
      type: 'saida',
      categoryId: 6,
      date: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 28),
    },
    {
      id: 7,
      userId: USER_ID,
      description: 'Consultoria extra',
      amount: 1800,
      type: 'entrada',
      categoryId: 2,
      date: new Date(new Date().getFullYear(), new Date().getMonth() - 2, 10),
    },
    {
      id: 8,
      userId: USER_ID,
      description: 'Academia',
      amount: 120,
      type: 'saida',
      categoryId: 4,
      date: new Date(new Date().getFullYear(), new Date().getMonth() - 3, 3),
    },
  ];

  private histories: TransactionHistory[] = [
    {
      id: 1,
      userId: USER_ID,
      transactionId: 1,
      changeDate: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 2, 9, 15),
    },
    {
      id: 2,
      userId: USER_ID,
      transactionId: 1,
      changeDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1, 8, 0),
    },
    {
      id: 3,
      userId: USER_ID,
      transactionId: 3,
      changeDate: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 5, 11, 30),
    },
    {
      id: 4,
      userId: USER_ID,
      transactionId: 3,
      changeDate: new Date(new Date().getFullYear(), new Date().getMonth(), 5, 18, 45),
    },
    {
      id: 5,
      userId: USER_ID,
      transactionId: 4,
      changeDate: new Date(new Date().getFullYear(), new Date().getMonth(), 12, 14, 20),
    },
  ];

  private scheduled: ScheduledTransaction[] = [
    {
      id: 1,
      userId: USER_ID,
      description: 'Mensalidade streaming',
      amount: 54.9,
      type: 'saida',
      categoryId: 4,
      scheduledDate: new Date(new Date().getFullYear(), new Date().getMonth(), 25),
    },
    {
      id: 2,
      userId: USER_ID,
      description: 'Recebimento cliente B',
      amount: 2400,
      type: 'entrada',
      categoryId: 2,
      scheduledDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 5),
    },
  ];

  getCurrentUser(): User {
    return { ...CURRENT_USER };
  }

  getCategories(): Category[] {
    return this.categories.map(cloneCategory);
  }

  createCategory(payload: Omit<Category, 'id'>): Category {
    const created: Category = {
      ...payload,
      id: ++this.nextCatId,
    };
    this.categories.push(created);
    return cloneCategory(created);
  }

  updateCategory(payload: UpdateCategoryPayload): Category | undefined {
    const row = this.categories.find((c) => c.id === payload.id);
    if (!row) {
      return undefined;
    }
    if (payload.name !== undefined) {
      row.name = payload.name;
    }
    if (payload.favorite !== undefined) {
      row.favorite = payload.favorite;
    }
    if (payload.color !== undefined) {
      row.color = payload.color;
    }
    if (payload.icon !== undefined) {
      row.icon = payload.icon;
    }
    return cloneCategory(row);
  }

  deleteCategory(id: number): boolean {
    const hasTx = this.rows.some((t) => t.categoryId === id);
    const hasSched = this.scheduled.some((s) => s.categoryId === id);
    if (hasTx || hasSched) {
      return false;
    }
    const ix = this.categories.findIndex((c) => c.id === id);
    if (ix < 0) {
      return false;
    }
    this.categories.splice(ix, 1);
    return true;
  }

  canDeleteCategory(id: number): boolean {
    const hasTx = this.rows.some((t) => t.categoryId === id);
    const hasSched = this.scheduled.some((s) => s.categoryId === id);
    if (hasTx || hasSched) {
      return false;
    }
    return this.categories.some((c) => c.id === id);
  }

  listTransactions(): Transaction[] {
    return this.rows.map(cloneTransaction);
  }

  listHistories(): TransactionHistory[] {
    return this.histories.map(cloneHistory);
  }

  createTransaction(payload: Omit<Transaction, 'id'>): Transaction {
    const created: Transaction = {
      ...payload,
      id: ++this.nextTxId,
      date: new Date(payload.date),
      userId: payload.userId,
    };
    this.rows.push(created);
    this.histories.push({
      id: ++this.nextHistoryId,
      userId: payload.userId,
      transactionId: created.id,
      changeDate: new Date(),
    });
    return cloneTransaction(created);
  }

  deleteTransaction(id: number): boolean {
    const ix = this.rows.findIndex((t) => t.id === id);
    if (ix < 0) {
      return false;
    }
    this.rows.splice(ix, 1);
    this.histories = this.histories.filter((h) => h.transactionId !== id);
    return true;
  }

  findById(id: number): Transaction | undefined {
    const row = this.rows.find((t) => t.id === id);
    return row ? cloneTransaction(row) : undefined;
  }

  listScheduledTransactions(): ScheduledTransaction[] {
    return this.scheduled.map(cloneScheduled);
  }

  createScheduledTransaction(payload: Omit<ScheduledTransaction, 'id'>): ScheduledTransaction {
    const created: ScheduledTransaction = {
      ...payload,
      id: ++this.nextScheduledId,
      scheduledDate: new Date(payload.scheduledDate),
    };
    this.scheduled.push(created);
    return cloneScheduled(created);
  }

  updateScheduledTransaction(payload: UpdateScheduledPayload): ScheduledTransaction | undefined {
    const row = this.scheduled.find((s) => s.id === payload.id);
    if (!row) {
      return undefined;
    }
    if (payload.description !== undefined) {
      row.description = payload.description;
    }
    if (payload.amount !== undefined) {
      row.amount = payload.amount;
    }
    if (payload.type !== undefined) {
      row.type = payload.type;
    }
    if (payload.categoryId !== undefined) {
      row.categoryId = payload.categoryId;
    }
    if (payload.scheduledDate !== undefined) {
      row.scheduledDate = new Date(payload.scheduledDate);
    }
    return cloneScheduled(row);
  }

  deleteScheduledTransaction(id: number): boolean {
    const ix = this.scheduled.findIndex((s) => s.id === id);
    if (ix < 0) {
      return false;
    }
    this.scheduled.splice(ix, 1);
    return true;
  }
}
