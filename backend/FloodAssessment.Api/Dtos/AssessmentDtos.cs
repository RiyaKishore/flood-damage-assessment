using System.ComponentModel.DataAnnotations;
using FloodAssessment.Api.Models;

namespace FloodAssessment.Api.Dtos;

// Sent by the client to create or update an assessment. The client generates Id
// itself (at capture time, offline) so this same payload can be replayed safely
// if a sync attempt is interrupted.
public class AssessmentUpsertDto
{
    [Required]
    public double Latitude { get; set; }

    [Required]
    public double Longitude { get; set; }

    [Required]
    [MaxLength(500)]
    public string Address { get; set; } = string.Empty;

    [Required]
    public FarmCondition Condition { get; set; }

    [Range(0, int.MaxValue)]
    public int TotalChickens { get; set; }

    [MaxLength(200)]
    public string? AssessorName { get; set; }

    [MaxLength(2000)]
    public string? Notes { get; set; }

    [Required]
    public DateTime CapturedAtUtc { get; set; }
}

public class PhotoSummaryDto
{
    public Guid Id { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public DateTime UploadedAtUtc { get; set; }
}

public class AssessmentResponseDto
{
    public Guid Id { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string Address { get; set; } = string.Empty;
    public FarmCondition Condition { get; set; }
    public int TotalChickens { get; set; }
    public string? AssessorName { get; set; }
    public string? Notes { get; set; }
    public DateTime CapturedAtUtc { get; set; }
    public DateTime SyncedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    public List<PhotoSummaryDto> Photos { get; set; } = new();

    public static AssessmentResponseDto FromEntity(Assessment a) => new()
    {
        Id = a.Id,
        Latitude = a.Latitude,
        Longitude = a.Longitude,
        Address = a.Address,
        Condition = a.Condition,
        TotalChickens = a.TotalChickens,
        AssessorName = a.AssessorName,
        Notes = a.Notes,
        CapturedAtUtc = a.CapturedAtUtc,
        SyncedAtUtc = a.SyncedAtUtc,
        UpdatedAtUtc = a.UpdatedAtUtc,
        Photos = a.Photos.Select(p => new PhotoSummaryDto
        {
            Id = p.Id,
            FileName = p.FileName,
            ContentType = p.ContentType,
            UploadedAtUtc = p.UploadedAtUtc
        }).ToList()
    };
}
