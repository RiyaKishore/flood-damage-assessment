import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AssessmentResponseDto, AssessmentUpsertDto, PhotoSummaryDto } from '../models/assessment.model';

// A stalled connection (e.g. an unreachable/misconfigured host) otherwise leaves
// the underlying promise pending forever, which would leave callers' loading
// state stuck with no way to recover. Timing out guarantees every call settles.
const REQUEST_TIMEOUT_MS = 15_000;
const UPLOAD_TIMEOUT_MS = 60_000;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  async upsertAssessment(id: string, dto: AssessmentUpsertDto): Promise<AssessmentResponseDto> {
    return firstValueFrom(
      this.http.put<AssessmentResponseDto>(`${this.baseUrl}/assessments/${id}`, dto).pipe(timeout(REQUEST_TIMEOUT_MS))
    );
  }

  async uploadPhoto(assessmentId: string, photoId: string, blob: Blob, fileName: string): Promise<PhotoSummaryDto> {
    const form = new FormData();
    form.append('photoId', photoId);
    form.append('file', blob, fileName);
    return firstValueFrom(
      this.http
        .post<PhotoSummaryDto>(`${this.baseUrl}/assessments/${assessmentId}/photos`, form)
        .pipe(timeout(UPLOAD_TIMEOUT_MS))
    );
  }

  async getAllAssessments(): Promise<AssessmentResponseDto[]> {
    return firstValueFrom(
      this.http.get<AssessmentResponseDto[]>(`${this.baseUrl}/assessments`).pipe(timeout(REQUEST_TIMEOUT_MS))
    );
  }

  async getAssessment(id: string): Promise<AssessmentResponseDto> {
    return firstValueFrom(
      this.http.get<AssessmentResponseDto>(`${this.baseUrl}/assessments/${id}`).pipe(timeout(REQUEST_TIMEOUT_MS))
    );
  }

  photoUrl(photoId: string): string {
    return `${this.baseUrl}/photos/${photoId}`;
  }
}
