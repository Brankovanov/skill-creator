import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, shareReplay } from 'rxjs';

export interface PlatformTarget {
  name: string;
  status: 'untested';
}

export interface SkillSummary {
  name: string;
  description: string;
  version: string;
  updated: string | null;
  compatibility: string | null;
  category: string;
  platforms: PlatformTarget[];
  sourceUrl: string | null;
  archive: string;
}

export interface CatalogueIndex {
  skills: SkillSummary[];
  targetPlatforms: string[];
}

export interface SkillFile {
  path: string;
  text: string | null;
}

export interface SkillDetail {
  name: string;
  files: SkillFile[];
}

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validName(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const name = value.normalize('NFKC');
  return [...name].length <= 64 && name === name.toLowerCase() &&
    /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(name);
}

function validSource(value: unknown): value is string | null {
  if (value === null) return true;
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'github.com' &&
      !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}

function parseIndex(value: unknown): CatalogueIndex {
  if (!isRecord(value) || !Array.isArray(value['skills']) ||
      !Array.isArray(value['targetPlatforms']) ||
      !value['targetPlatforms'].every((item: unknown) => typeof item === 'string')) {
    throw new Error('Invalid catalogue index.');
  }
  const targetPlatforms: string[] = value['targetPlatforms'];
  const skills: SkillSummary[] = value['skills'].map((item: unknown) => {
    if (!isRecord(item) || !validName(item['name']) ||
        typeof item['description'] !== 'string' || !item['description'].trim() ||
        typeof item['version'] !== 'string' || !item['version'].trim() ||
        typeof item['category'] !== 'string' || !item['category'].trim() ||
        !(item['updated'] === null || typeof item['updated'] === 'string') ||
        !(item['compatibility'] === null || typeof item['compatibility'] === 'string') ||
        !validSource(item['sourceUrl']) ||
        item['archive'] !== `catalogue/archives/${encodeURIComponent(item['name'])}.zip` ||
        !Array.isArray(item['platforms']) ||
        !item['platforms'].every((platform: unknown) => isRecord(platform) &&
          typeof platform['name'] === 'string' && targetPlatforms.includes(platform['name']) &&
          platform['status'] === 'untested')) {
      throw new Error('Invalid skill metadata in catalogue index.');
    }
    return {
      name: item['name'],
      description: item['description'],
      version: item['version'],
      updated: item['updated'],
      compatibility: item['compatibility'],
      category: item['category'],
      platforms: item['platforms'].map((platform: { name: string }) => ({
        name: platform.name, status: 'untested' as const
      })),
      sourceUrl: item['sourceUrl'],
      archive: item['archive']
    };
  });
  if (new Set(skills.map(skill => skill.name)).size !== skills.length) {
    throw new Error('Duplicate skill name in catalogue index.');
  }
  return { skills, targetPlatforms };
}

function parseDetail(value: unknown, name: string): SkillDetail {
  if (!isRecord(value) || value['name'] !== name || !Array.isArray(value['files'])) {
    throw new Error('Invalid skill contents.');
  }
  const files: SkillFile[] = value['files'].map((item: unknown) => {
    if (!isRecord(item) || typeof item['path'] !== 'string' ||
        item['path'].includes('\\') || item['path'].split('/').some(part => !part || part === '.' || part === '..') ||
        !(item['text'] === null || typeof item['text'] === 'string')) {
      throw new Error('Invalid skill file in catalogue.');
    }
    return { path: item['path'], text: item['text'] };
  });
  if (!files.some(file => file.path === 'SKILL.md' && file.text !== null) ||
      new Set(files.map(file => file.path)).size !== files.length) {
    throw new Error('Skill contents are incomplete or duplicated.');
  }
  return { name, files };
}

@Injectable({ providedIn: 'root' })
export class Catalogue {
  private readonly http = inject(HttpClient);
  readonly index$ = this.http.get<unknown>('catalogue/index.json').pipe(
    map(parseIndex),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  detail(skill: SkillSummary) {
    return this.http.get<unknown>(`catalogue/skills/${encodeURIComponent(skill.name)}.json`).pipe(
      map(value => parseDetail(value, skill.name))
    );
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'The catalogue could not be loaded.';
}
