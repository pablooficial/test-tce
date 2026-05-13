/** Categoria financeira — vinculada ao usuário (1:N users → categories). */
export interface Category {
  id: number;
  userId: number;
  name: string;
  favorite: boolean;
  /** Cor de exibição (hex), ex.: #3b82f6 */
  color: string;
  /** Classe PrimeIcons, ex.: pi pi-tag */
  icon: string;
}
