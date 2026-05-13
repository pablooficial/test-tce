import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Store } from '@ngxs/store';
import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';

import type { Category } from '../../core/models/category.model';
import { FinanceGateway } from '../../core/data/finance-gateway.service';
import {
  AddCategory,
  DeleteCategory,
  UpdateCategory,
} from '../../core/state/finance.actions';
import { FinanceState } from '../../core/state/finance.state';
import { CATEGORY_COLOR_PRESETS, CATEGORY_ICON_OPTIONS } from '../../shared/category/category-ui.constants';

@Component({
  selector: 'app-categories-page',
  imports: [
    Card,
    Button,
    Dialog,
    ReactiveFormsModule,
    FormsModule,
    InputText,
    CurrencyPipe,
  ],
  templateUrl: './categories.page.html',
  styleUrl: './categories.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriesPage {
  private readonly store = inject(Store);
  private readonly fb = inject(FormBuilder);
  private readonly messageService = inject(MessageService);
  private readonly gateway = inject(FinanceGateway);

  readonly user = this.store.selectSignal(FinanceState.user);
  readonly categories = this.store.selectSignal(FinanceState.categories);
  readonly favoriteCategories = this.store.selectSignal(FinanceState.favoriteCategories);
  readonly transactions = this.store.selectSignal(FinanceState.transactions);

  readonly searchText = signal('');

  readonly filteredCategories = computed(() => {
    const q = this.searchText().trim().toLowerCase();
    const list = [...this.categories()].sort((a, b) => a.name.localeCompare(b.name));
    if (q.length === 0) {
      return list;
    }
    return list.filter((c) => c.name.toLowerCase().includes(q));
  });

  readonly countByCategoryId = computed(() => {
    const map = new Map<number, number>();
    for (const t of this.transactions()) {
      map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + 1);
    }
    return map;
  });

  readonly totalByCategoryId = computed(() => {
    const map = new Map<number, number>();
    for (const t of this.transactions()) {
      const delta = t.type === 'entrada' ? t.amount : -t.amount;
      map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + delta);
    }
    return map;
  });

  readonly dialogOpen = signal(false);
  readonly editingCategoryId = signal<number | null>(null);

  readonly colorPresets = CATEGORY_COLOR_PRESETS;
  readonly iconOptions = CATEGORY_ICON_OPTIONS;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(80)]],
    icon: this.fb.nonNullable.control<string>(String(CATEGORY_ICON_OPTIONS[0]), [
      Validators.required,
    ]),
    color: this.fb.nonNullable.control<string>(String(CATEGORY_COLOR_PRESETS[0]), [
      Validators.required,
    ]),
    favorite: this.fb.nonNullable.control(false),
  });

  onSearchInput(value: string): void {
    this.searchText.set(value);
  }

  openCreate(): void {
    this.editingCategoryId.set(null);
    this.form.reset({
      name: '',
      icon: String(CATEGORY_ICON_OPTIONS[0]),
      color: String(CATEGORY_COLOR_PRESETS[0]),
      favorite: false,
    });
    this.dialogOpen.set(true);
  }

  openEdit(c: Category): void {
    this.editingCategoryId.set(c.id);
    this.form.reset({
      name: c.name,
      icon: c.icon,
      color: c.color,
      favorite: c.favorite,
    });
    this.dialogOpen.set(true);
  }

  closeDialog(): void {
    this.dialogOpen.set(false);
    this.editingCategoryId.set(null);
  }

  pickColor(hex: string): void {
    this.form.patchValue({ color: hex });
  }

  pickIcon(icon: string): void {
    this.form.patchValue({ icon });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const uid = this.user().id > 0 ? this.user().id : 1;
    const editId = this.editingCategoryId();
    if (editId !== null) {
      this.store.dispatch(
        new UpdateCategory({
          id: editId,
          name: v.name,
          icon: v.icon,
          color: v.color,
          favorite: v.favorite,
        }),
      );
      this.messageService.add({
        severity: 'success',
        summary: 'Categoria atualizada',
        detail: 'As alterações foram salvas.',
      });
    } else {
      this.store.dispatch(
        new AddCategory({
          userId: uid,
          name: v.name,
          icon: v.icon,
          color: v.color,
          favorite: v.favorite,
        }),
      );
      this.messageService.add({
        severity: 'success',
        summary: 'Categoria criada',
        detail: 'Nova categoria adicionada.',
      });
    }
    this.closeDialog();
  }

  toggleFavorite(c: Category): void {
    this.store.dispatch(new UpdateCategory({ id: c.id, favorite: !c.favorite }));
  }

  remove(c: Category): void {
    if (!this.gateway.canDeleteCategory(c.id)) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Não é possível excluir',
        detail: 'Existem transações ou agendamentos vinculados a esta categoria.',
      });
      return;
    }
    this.store.dispatch(new DeleteCategory(c.id));
    this.messageService.add({
      severity: 'info',
      summary: 'Categoria removida',
      detail: `"${c.name}" foi excluída.`,
    });
  }

  txCount(categoryId: number): number {
    return this.countByCategoryId().get(categoryId) ?? 0;
  }

  netTotal(categoryId: number): number {
    return this.totalByCategoryId().get(categoryId) ?? 0;
  }
}
