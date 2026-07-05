export enum FarmCondition {
  Good = 'Good',
  Moderate = 'Moderate',
  Bad = 'Bad'
}

// `id` is generated on the client (crypto.randomUUID()) and sent as the route
// parameter on the upsert PUT, since the server treats it as the primary key
// from creation (see backend AssessmentsController).
export interface AssessmentUpsertDto {
  latitude: number;
  longitude: number;
  address: string;
  condition: FarmCondition;
  totalChickens: number;
  assessorName?: string;
  notes?: string;
  capturedAtUtc: string;
}

export interface PhotoSummaryDto {
  id: string;
  fileName: string;
  contentType: string;
  uploadedAtUtc: string;
}

export interface AssessmentResponseDto extends AssessmentUpsertDto {
  id: string;
  syncedAtUtc: string;
  updatedAtUtc: string;
  photos: PhotoSummaryDto[];
}
