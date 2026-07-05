import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiService } from '../../core/services/api.service';
import { GeolocationService } from '../../core/services/geolocation.service';
import { AssessorService } from '../../core/services/assessor.service';
import { AssessmentUpsertDto, FarmCondition } from '../../core/models/assessment.model';

interface StagedPhoto {
  id: string;
  fileName: string;
  contentType: string;
  blob: Blob | null;
  previewUrl: string;
  isExisting: boolean;
}

@Component({
  selector: 'app-assessment-form',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatSnackBarModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './assessment-form.component.html',
  styleUrl: './assessment-form.component.scss'
})
export class AssessmentFormComponent implements OnInit {
  readonly FarmCondition = FarmCondition;

  private fb = inject(FormBuilder);

  form = this.fb.group({
    address: ['', Validators.required],
    latitude: [null as number | null, Validators.required],
    longitude: [null as number | null, Validators.required],
    condition: [FarmCondition.Good, Validators.required],
    totalChickens: [null as number | null, [Validators.required, Validators.min(0)]],
    assessorName: [''],
    notes: ['']
  });

  readonly editingId = signal<string | null>(null);
  originalCapturedAtUtc: string | null = null;
  readonly locating = signal(false);
  readonly saving = signal(false);
  readonly locationError = signal<string | null>(null);
  readonly photos = signal<StagedPhoto[]>([]);

  readonly loadError = signal<string | null>(null);

  constructor(
    private api: ApiService,
    private geo: GeolocationService,
    private assessor: AssessorService,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  async ngOnInit(): Promise<void> {
    this.form.patchValue({ assessorName: this.assessor.name() });

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    try {
      const existing = await this.api.getAssessment(id);

      this.editingId.set(existing.id);
      this.originalCapturedAtUtc = existing.capturedAtUtc;
      this.form.patchValue({
        address: existing.address,
        latitude: existing.latitude,
        longitude: existing.longitude,
        condition: existing.condition,
        totalChickens: existing.totalChickens,
        assessorName: existing.assessorName ?? '',
        notes: existing.notes ?? ''
      });

      this.photos.set(
        existing.photos.map(p => ({
          id: p.id,
          fileName: p.fileName,
          contentType: p.contentType,
          blob: null,
          previewUrl: this.api.photoUrl(p.id),
          isExisting: true
        }))
      );
    } catch {
      this.loadError.set('Could not load this assessment. Check your connection and try again.');
    }
  }

  async useCurrentLocation(): Promise<void> {
    this.locating.set(true);
    this.locationError.set(null);
    try {
      const coords = await this.geo.getCurrentPosition();
      this.form.patchValue({ latitude: coords.latitude, longitude: coords.longitude });
    } catch (err) {
      this.locationError.set(err instanceof Error ? err.message : 'Unable to get location.');
    } finally {
      this.locating.set(false);
    }
  }

  onPhotosSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    if (!files) return;

    const newPhotos: StagedPhoto[] = Array.from(files).map(file => ({
      id: crypto.randomUUID(),
      fileName: file.name,
      contentType: file.type || 'image/jpeg',
      blob: file,
      previewUrl: URL.createObjectURL(file),
      isExisting: false
    }));
    this.photos.update(photos => [...photos, ...newPhotos]);

    input.value = '';
  }

  removePhoto(photoId: string): void {
    this.photos.update(photos => photos.filter(p => p.id !== photoId));
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const value = this.form.getRawValue();
    this.assessor.setName(value.assessorName ?? '');

    const id = this.editingId() ?? crypto.randomUUID();
    const nowIso = new Date().toISOString();

    const dto: AssessmentUpsertDto = {
      latitude: value.latitude!,
      longitude: value.longitude!,
      address: value.address!,
      condition: value.condition!,
      totalChickens: value.totalChickens!,
      assessorName: value.assessorName || undefined,
      notes: value.notes || undefined,
      capturedAtUtc: this.originalCapturedAtUtc ?? nowIso
    };

    try {
      await this.api.upsertAssessment(id, dto);

      for (const photo of this.photos()) {
        if (photo.isExisting || !photo.blob) continue;
        await this.api.uploadPhoto(id, photo.id, photo.blob, photo.fileName);
      }

      this.snackBar.open('Assessment saved.', 'OK', { duration: 4000 });
      this.router.navigate(['/assessments', id]);
    } catch {
      this.snackBar.open('Could not save. Check your connection and try again.', 'OK', { duration: 5000 });
    } finally {
      this.saving.set(false);
    }
  }
}
