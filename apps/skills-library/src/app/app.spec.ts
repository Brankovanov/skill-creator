import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withHashLocation } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { Directory } from './directory/directory';
import { SkillPage } from './skill-page/skill-page';
import { Welcome } from './welcome/welcome';

const index = {
  targetPlatforms: ['GitHub Copilot', 'Claude Code'],
  skills: [
    {
      name: 'commit-helper', description: 'Suggests commit messages. Use when reviewing changes.',
      version: '1.0.0', updated: null, compatibility: null, category: 'Development',
      platforms: [{ name: 'GitHub Copilot', status: 'untested' }], sourceUrl: null,
      archive: 'catalogue/archives/commit-helper.zip'
    },
    {
      name: 'skill-creator', description: 'Creates skills. Use when authoring skills.',
      version: '1.1.0', updated: '2026-01-01', compatibility: null, category: 'Authoring',
      platforms: [{ name: 'Claude Code', status: 'untested' }], sourceUrl: null,
      archive: 'catalogue/archives/skill-creator.zip'
    }
  ]
};

function required<T extends Element>(root: Element, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing test element: ${selector}`);
  return element;
}

describe('application navigation', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes, withHashLocation())]
    });
  });

  it('routes to the directory and filters and sorts the loaded skills', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/', Welcome);
    expect(harness.routeNativeElement?.textContent).toContain('AI SKILLS');
    await harness.navigateByUrl('/skills', Directory);
    TestBed.inject(HttpTestingController).expectOne('catalogue/index.json').flush(index);
    harness.detectChanges();
    const root = harness.routeNativeElement;
    if (!root) throw new Error('Directory was not rendered');
    expect(root.textContent).toContain('SHOWING 2 OF 2 SKILLS');
    const search = required<HTMLInputElement>(root, '#skill-search');
    search.value = 'commit';
    search.dispatchEvent(new Event('input'));
    harness.detectChanges();
    expect(root.textContent).toContain('SHOWING 1 OF 2 SKILLS');
    expect(root.querySelectorAll('.skill-row')).toHaveLength(1);
    required<HTMLButtonElement>(root, '.listing-meta button').click();
    const platform = required<HTMLSelectElement>(root, '#platform');
    platform.value = 'Claude Code';
    platform.dispatchEvent(new Event('change'));
    harness.detectChanges();
    expect(root.querySelector('.skill-row h2')?.textContent).toContain('skill-creator');
    required<HTMLButtonElement>(root, '.listing-meta button').click();
    const sort = required<HTMLSelectElement>(root, '#sort');
    sort.value = 'name-desc';
    sort.dispatchEvent(new Event('change'));
    harness.detectChanges();
    expect(root.querySelector('.skill-row h2')?.textContent).toContain('skill-creator');
    search.value = 'no matches';
    search.dispatchEvent(new Event('input'));
    harness.detectChanges();
    expect(root.textContent).toContain('NO SKILLS MATCH');
  });

  it('shows an explicit error for malformed catalogue data', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/skills', Directory);
    TestBed.inject(HttpTestingController).expectOne('catalogue/index.json').flush({ skills: 'invalid' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('CATALOGUE UNAVAILABLE');
  });

  it('shows files as text and exposes only the configured archive', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/skills/skill-creator', SkillPage);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('catalogue/index.json').flush(index);
    http.expectOne('catalogue/skills/skill-creator.json').flush({
      name: 'skill-creator',
      files: [
        { path: 'SKILL.md', text: '# Creator\n\n## Workflow\nCreate a skill.' },
        { path: 'references/guide.md', text: '<script id="untrusted">not code</script>' }
      ]
    });
    harness.detectChanges();
    const root = harness.routeNativeElement;
    if (!root) throw new Error('Skill page was not rendered');
    expect(root.querySelector<HTMLAnchorElement>('[download]')?.getAttribute('href'))
      .toBe('catalogue/archives/skill-creator.zip');
    expect(root.textContent).toContain('SOURCE UNAVAILABLE');
    const fileButton = [...root.querySelectorAll('button')].find(button => button.textContent?.includes('references/guide.md'));
    expect(fileButton).toBeDefined();
    fileButton?.click();
    harness.detectChanges();
    expect(root.querySelector('#file-viewer')?.textContent).toContain('<script id="untrusted">not code</script>');
    expect(root.querySelector('#file-viewer script')).toBeNull();
  });

  it('reports an unknown skill without inventing details', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/skills/missing', SkillPage);
    TestBed.inject(HttpTestingController).expectOne('catalogue/index.json').flush(index);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('SKILL NOT FOUND');
  });

  it('uses a configured GitHub source link', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/skills/skill-creator', SkillPage);
    const http = TestBed.inject(HttpTestingController);
    const sourceUrl = 'https://github.com/example/ai-skills/tree/main/skills/skill-creator';
    http.expectOne('catalogue/index.json').flush({
      ...index,
      skills: index.skills.map(skill => skill.name === 'skill-creator' ? { ...skill, sourceUrl } : skill)
    });
    http.expectOne('catalogue/skills/skill-creator.json').flush({
      name: 'skill-creator', files: [{ path: 'SKILL.md', text: '# Creator' }]
    });
    harness.detectChanges();
    const root = harness.routeNativeElement;
    if (!root) throw new Error('Skill page was not rendered');
    const link = required<HTMLAnchorElement>(root, 'a[target="_blank"]');
    expect(link.href).toBe(sourceUrl);
    expect(link.rel).toContain('noopener');
  });

  it('rejects file paths that escape a skill package', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/skills/skill-creator', SkillPage);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('catalogue/index.json').flush(index);
    http.expectOne('catalogue/skills/skill-creator.json').flush({
      name: 'skill-creator',
      files: [{ path: 'SKILL.md', text: '# Creator' }, { path: '../outside', text: 'not allowed' }]
    });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('SKILL UNAVAILABLE');
  });

  it('moves focus to the main content without changing the route', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const skip = host.querySelector<HTMLAnchorElement>('.skip-link');
    const main = host.querySelector<HTMLElement>('#main-content');
    const hash = document.location.hash;
    expect(skip).not.toBeNull();
    expect(main).not.toBeNull();
    skip?.click();
    expect(document.activeElement).toBe(main);
    expect(document.location.hash).toBe(hash);
  });
});
