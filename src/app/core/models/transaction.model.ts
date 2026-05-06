export interface Transaction {
  id: number;
  description: string;
  amount: number;
  type: 'entrada' | 'saida';
  categoryId: number;
  date: Date;
}
