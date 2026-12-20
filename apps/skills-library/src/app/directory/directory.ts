import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Catalogue, CatalogueIndex, LoadState, SkillSummary, errorMessage } from '../catalogue/catalogue';

@Component({
  selector: 'app-directory',
  imports: [RouterLink],
  templateUrl: './directory.html',
  styleUrl: './directory.scss'
})
export class Directory {
  private readonly catalogue = inject(Catalogue);
  protected readonly query = signal('');
  protected readonly category = signal('');
  protected readonly platform = signal('');
  protected readonly sort = signal('name');

  protected readonly state = toSignal(
    this.catalogue.index$.pipe(
      map((data): LoadState<CatalogueIndex> => ({ status: 'ready', data })),
      catchError((error: unknown) => of<LoadState<CatalogueIndex>>({ status: 'error', message: errorMessage(error) }))
    ),
    { initialValue: { status: 'loading' } as LoadState<CatalogueIndex> }
  );

  protected readonly categories = computed(() => {
    const state = this.state();
    return state.status === 'ready'
      ? [...new Set(state.data.skills.map(skill => skill.category))].sort((a, b) => a.localeCompare(b))
      : [];
  });

  protected readonly filtered = computed(() => {
    const state = this.state();
    if (state.status !== 'ready') return [];
    const query = this.query().trim().toLocaleLowerCase();
    const category = this.category();
    const platform = this.platform();
    const skills = state.data.skills.filter(skill =>
      (!query || `${skill.name} ${skill.description}`.toLocaleLowerCase().includes(query)) &&
      (!category || skill.category === category) &&
      (!platform || skill.platforms.some(target => target.name === platform))
    );
    return skills.sort((a, b) => this.compare(a, b, this.sort()));
  });

  protected reset(): void {
    this.query.set('');
    this.category.set('');
    this.platform.set('');
    this.sort.set('name');
  }

  private compare(a: SkillSummary, b: SkillSummary, order: string): number {
    if (order === 'name-desc') return b.name.localeCompare(a.name);
    if (order === 'category') return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
    if (order === 'updated') {
      if (a.updated && b.updated) return b.updated.localeCompare(a.updated) || a.name.localeCompare(b.name);
      if (a.updated) return -1;
      if (b.updated) return 1;
    }
    return a.name.localeCompare(b.name);
  }
}
