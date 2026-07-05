import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ApiService } from '../../core/services/api.service';
import { AssessmentResponseDto } from '../../core/models/assessment.model';
import { ConditionChipComponent } from '../../shared/condition-chip.component';

@Component({
  selector: 'app-server-records',
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    ConditionChipComponent
  ],
  templateUrl: './server-records.component.html',
  styleUrl: './server-records.component.scss'
})
export class ServerRecordsComponent implements OnInit {
  readonly records = signal<AssessmentResponseDto[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.refresh();
  }

  async refresh(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.records.set(await this.api.getAllAssessments());
    } catch {
      this.error.set('Could not reach the server. This view needs an internet connection.');
    } finally {
      this.loading.set(false);
    }
  }

  photoUrl(photoId: string): string {
    return this.api.photoUrl(photoId);
  }
}
