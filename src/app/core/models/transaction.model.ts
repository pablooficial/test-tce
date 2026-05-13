/** Lançamento efetivo — obrigatório vínculo com categoria (1:N categories → transactions). */
export interface Transaction {
  id: number;
  userId: number;
  description: string;
  amount: number;
  type: 'entrada' | 'saida';
  categoryId: number;
  date: Date;
}
