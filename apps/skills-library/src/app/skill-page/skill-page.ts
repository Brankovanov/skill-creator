import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap, tap } from 'rxjs';
import { Catalogue, LoadState, SkillDetail, SkillSummary, errorMessage } from '../catalogue/catalogue';

interface LoadedSkill {
  summary: SkillSummary;
  detail: SkillDetail;
}

type DetailState = LoadState<LoadedSkill> | { status: 'not-found' };

function section(text: string, names: string[]): string | null {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex(line => {
    const heading = /^##\s+(.+?)\s*$/.exec(line);
    return heading !== null && names.includes(heading[1].toLowerCase());
  });
  if (start < 0) return null;
  const following = lines.slice(start + 1);
  const end = following.findIndex(line => /^##\s+/.test(line));
  const result = following.slice(0, end < 0 ? undefined : end).join('\n').trim();
  return result || null;
}

@Component({
  selector: 'app-skill-page',
  imports: [RouterLink],
  templateUrl: './skill-page.html',
  styleUrl: './skill-page.scss'
})
export class SkillPage {
  private readonly route = inject(ActivatedRoute);
  private readonly catalogue = inject(Catalogue);
  private readonly document = inject(DOCUMENT);
  private readonly title = inject(Title);
  protected readonly selectedPath = signal('SKILL.md');

  protected readonly state = toSignal(
    this.route.paramMap.pipe(
      tap(() => this.selectedPath.set('SKILL.md')),
      switchMap(params => this.catalogue.index$.pipe(
        switchMap(index => {
          const summary = index.skills.find(skill => skill.name === params.get('name'));
          if (!summary) return of<DetailState>({ status: 'not-found' });
          return this.catalogue.detail(summary).pipe(
            map((detail): DetailState => {
              this.title.setTitle(`${summary.name} | AI Skills Library`);
              return { status: 'ready', data: { summary, detail } };
            }),
            startWith<DetailState>({ status: 'loading' }),
            catchError((error: unknown) => of<DetailState>({ status: 'error', message: errorMessage(error) }))
          );
        }),
        startWith<DetailState>({ status: 'loading' }),
        catchError((error: unknown) => of<DetailState>({ status: 'error', message: errorMessage(error) }))
      ))
    ),
    { initialValue: { status: 'loading' } as DetailState }
  );

  protected readonly selectedFile = computed(() => {
    const state = this.state();
    return state.status === 'ready'
      ? state.data.detail.files.find(file => file.path === this.selectedPath()) ?? null
      : null;
  });

  protected readonly skillText = computed(() => {
    const state = this.state();
    return state.status === 'ready'
      ? state.data.detail.files.find(file => file.path === 'SKILL.md')?.text ?? ''
      : '';
  });

  protected readonly capabilities = computed(() =>
    section(this.skillText(), ['operating modes', 'workflow', 'capabilities'])
  );
  protected readonly boundaries = computed(() =>
    section(this.skillText(), ['non-negotiable boundaries', 'constraints and permissions', 'core principles'])
  );
  protected readonly history = computed(() => {
    const state = this.state();
    return state.status === 'ready'
      ? state.data.detail.files.find(file => /^(changelog|history)\.md$/i.test(file.path)) ?? null
      : null;
  });

  protected activation(description: string): string {
    const match = /\buse when\b[\s\S]*/i.exec(description);
    return match?.[0] ?? 'See SKILL.md for activation conditions.';
  }

  protected showFile(path: string): void {
    this.selectedPath.set(path);
    this.document.getElementById('file-viewer')?.focus();
  }
}
