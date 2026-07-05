import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'flood-assessment.assessor-name';

// Remembers the assessor's name on the device so it doesn't have to be retyped
// on every site visit - a small convenience that matters when filling out dozens
// of forms per day in the field.
@Injectable({ providedIn: 'root' })
export class AssessorService {
  readonly name = signal(localStorage.getItem(STORAGE_KEY) ?? '');

  setName(value: string): void {
    this.name.set(value);
    localStorage.setItem(STORAGE_KEY, value);
  }
}
