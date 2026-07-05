import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiService } from '../../core/services/api.service';
import { AssessorService } from '../../core/services/assessor.service';
import { AssessmentResponseDto } from '../../core/models/assessment.model';
import { ConditionChipComponent } from '../../shared/condition-chip.component';

@Component({
  selector: 'app-assessment-list',
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    ConditionChipComponent
  ],
  templateUrl: './assessment-list.component.html',
  styleUrl: './assessment-list.component.scss'
})
export class AssessmentListComponent implements OnInit {
  readonly assessments = signal<AssessmentResponseDto[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  constructor(
    private api: ApiService,
    protected assessor: AssessorService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const all = await this.api.getAllAssessments();
      const name = this.assessor.name();
      this.assessments.set(name ? all.filter(a => a.assessorName === name) : []);
    } catch {
      this.error.set('Could not reach the server. Check your connection and try again.');
    } finally {
      this.loading.set(false);
    }
  }

  thumbnailUrl(a: AssessmentResponseDto): string | null {
    return a.photos.length > 0 ? this.api.photoUrl(a.photos[0].id) : null;
  }
}
