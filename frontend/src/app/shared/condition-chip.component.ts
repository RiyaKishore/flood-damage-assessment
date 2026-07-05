import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FarmCondition } from '../core/models/assessment.model';

@Component({
  selector: 'app-condition-chip',
  imports: [MatIconModule],
  template: `
    <span class="condition-chip" [class]="condition.toLowerCase()">
      <mat-icon>{{ icon }}</mat-icon>
      {{ condition }}
    </span>
  `,
  styles: [`
    .condition-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 10px 3px 8px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 600;
      white-space: nowrap;

      mat-icon {
        font-size: 15px;
        height: 15px;
        width: 15px;
      }
    }
    .good { background: var(--app-good-bg, #e6f5ed); color: var(--app-good, #1e8e5a); }
    .moderate { background: var(--app-moderate-bg, #fdf0e2); color: var(--app-moderate, #b5650a); }
    .bad { background: var(--app-bad-bg, #fbe9e9); color: var(--app-bad, #c62828); }
  `]
})
export class ConditionChipComponent {
  @Input({ required: true }) condition!: FarmCondition;

  get icon(): string {
    switch (this.condition) {
      case FarmCondition.Good: return 'check_circle';
      case FarmCondition.Moderate: return 'warning';
      case FarmCondition.Bad: return 'dangerous';
      default: return 'help';
    }
  }
}
