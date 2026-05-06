import { Injectable } from '@angular/core';

import type { FinancePort } from '../domain/ports/finance.port';
import type { Category } from '../models/category.model';
import type { Transaction } from '../models/transaction.model';
import type { TransactionHistory } from '../models/transaction-history.model';

const CATEGORIES: Category[] = [
  { id: 1, name: 'Salário' },
  { id: 2, name: 'Freelance' },
  { id: 3, name: 'Moradia' },
  { id: 4, name: 'Alimentação' },
  { id: 5, name: 'Transporte' },
  { id: 6, name: 'Investimentos' },
];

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

/** Persistência em memória — substituível por HTTP sem alterar o estado NGXS. */
@Injectable({ providedIn: 'root' })
export class FinanceGateway implements FinancePort {
  private nextId = 100;
  private nextHistoryId = 50;

  private rows: Transaction[] = [
    {
      id: 1,
      description: 'Salário mensal',
      amount: 8500,
      type: 'entrada',
      categoryId: 1,
      date: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    },
    {
      id: 2,
      description: 'Projeto web — cliente A',
      amount: 3200,
      type: 'entrada',
      categoryId: 2,
      date: new Date(new Date().getFullYear(), new Date().getMonth(), 8),
    },
    {
      id: 3,
      description: 'Aluguel',
      amount: 2200,
      type: 'saida',
      categoryId: 3,
      date: new Date(new Date().getFullYear(), new Date().getMonth(), 5),
    },
    {
      id: 4,
      description: 'Supermercado',
      amount: 890.5,
      type: 'saida',
      categoryId: 4,
      date: new Date(new Date().getFullYear(), new Date().getMonth(), 12),
    },
    {
      id: 5,
      description: 'Combustível',
      amount: 420,
      type: 'saida',
      categoryId: 5,
      date: new Date(new Date().getFullYear(), new Date().getMonth(), 14),
    },
    {
      id: 6,
      description: 'Aporte fundo emergência',
      amount: 1500,
      type: 'saida',
      categoryId: 6,
      date: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 28),
    },
    {
      id: 7,
      description: 'Consultoria extra',
      amount: 1800,
      type: 'entrada',
      categoryId: 2,
      date: new Date(new Date().getFullYear(), new Date().getMonth() - 2, 10),
    },
    {
      id: 8,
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
      transactionId: 1,
      changeDate: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 2, 9, 15),
    },
    {
      id: 2,
      transactionId: 1,
      changeDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1, 8, 0),
    },
    {
      id: 3,
      transactionId: 3,
      changeDate: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 5, 11, 30),
    },
    {
      id: 4,
      transactionId: 3,
      changeDate: new Date(new Date().getFullYear(), new Date().getMonth(), 5, 18, 45),
    },
    {
      id: 5,
      transactionId: 4,
      changeDate: new Date(new Date().getFullYear(), new Date().getMonth(), 12, 14, 20),
    },
  ];

  getCategories(): Category[] {
    return [...CATEGORIES];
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
      id: ++this.nextId,
      date: new Date(payload.date),
    };
    this.rows.push(created);
    this.histories.push({
      id: ++this.nextHistoryId,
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
}
