import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiService } from '../../core/services/api.service';
import { AssessmentResponseDto } from '../../core/models/assessment.model';
import { ConditionChipComponent } from '../../shared/condition-chip.component';

@Component({
  selector: 'app-assessment-detail',
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, ConditionChipComponent],
  templateUrl: './assessment-detail.component.html',
  styleUrl: './assessment-detail.component.scss'
})
export class AssessmentDetailComponent implements OnInit {
  readonly assessment = signal<AssessmentResponseDto | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);

  constructor(
    private route: ActivatedRoute,
    private api: ApiService
  ) {}

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    this.loading.set(true);
    try {
      this.assessment.set(await this.api.getAssessment(id));
    } catch {
      this.notFound.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  photoUrl(photoId: string): string {
    return this.api.photoUrl(photoId);
  }
}
