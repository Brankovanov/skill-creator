import { Routes } from '@angular/router';
import { Directory } from './directory/directory';
import { SkillPage } from './skill-page/skill-page';
import { Welcome } from './welcome/welcome';

export const routes: Routes = [
  { path: '', component: Welcome, pathMatch: 'full', title: 'AI Skills Library' },
  { path: 'skills', component: Directory, title: 'Directory | AI Skills Library' },
  { path: 'skills/:name', component: SkillPage, title: 'Skill | AI Skills Library' },
  { path: '**', redirectTo: '' }
];
