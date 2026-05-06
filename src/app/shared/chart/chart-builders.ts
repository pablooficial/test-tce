import type { Category } from '../../core/models/category.model';
import type { Transaction } from '../../core/models/transaction.model';

function signedAmount(t: Transaction): number {
  return t.type === 'entrada' ? t.amount : -t.amount;
}

/** Agrupa por YYYY-MM e acumula saldo ao longo dos meses (ordenado). */
export function buildBalanceEvolutionChart(transactions: Transaction[]): {
  labels: string[];
  values: number[];
} {
  const txs = [...transactions].sort((a, b) => a.date.getTime() - b.date.getTime());
  if (txs.length === 0) {
    return { labels: [], values: [] };
  }

  const monthTotals = new Map<string, number>();
  for (const t of txs) {
    const d = t.date instanceof Date ? t.date : new Date(t.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthTotals.set(key, (monthTotals.get(key) ?? 0) + signedAmount(t));
  }

  const keys = [...monthTotals.keys()].sort();
  let running = 0;
  const values: number[] = [];
  const labels = keys.map((k) => {
    const [y, m] = k.split('-').map(Number);
    const raw = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', {
      month: 'short',
      year: '2-digit',
    });
    running += monthTotals.get(k) ?? 0;
    values.push(running);
    const label = raw.charAt(0).toUpperCase() + raw.slice(1);
    return label;
  });

  return { labels, values };
}

/**
 * Detalhe da transação: compara o saldo líquido acumulado por categoria (todas as transações)
 * com o valor desta transação (com sinal) na respectiva categoria.
 * Recalcula sempre que a lista de transações ou a transação atual mudam no store.
 */
export function buildCategoryDetailComparison(
  transactions: Transaction[],
  categories: Category[],
  current: Transaction,
): Readonly<{
  labels: string[];
  categoryNet: number[];
  transactionSigned: number[];
  categoryId: number;
}> {
  const nets = new Map<number, number>();
  for (const t of transactions) {
    const net = signedAmount(t);
    nets.set(t.categoryId, (nets.get(t.categoryId) ?? 0) + net);
  }

  const ordered = [...categories].sort((a, b) => a.id - b.id);
  const labels = ordered.map((c) => c.name);
  const categoryNet = ordered.map((c) => nets.get(c.id) ?? 0);

  const signedCurrent = signedAmount(current);
  const transactionSigned = ordered.map((c) =>
    c.id === current.categoryId ? signedCurrent : 0,
  );

  return {
    labels,
    categoryNet,
    transactionSigned,
    categoryId: current.categoryId,
  };
}
