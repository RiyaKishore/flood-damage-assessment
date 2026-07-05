using System.ComponentModel.DataAnnotations;

namespace FloodAssessment.Api.Models;

public class Photo
{
    [Key]
    public Guid Id { get; set; }

    [Required]
    public Guid AssessmentId { get; set; }

    public Assessment? Assessment { get; set; }

    [Required]
    [MaxLength(260)]
    public string FileName { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string ContentType { get; set; } = string.Empty;

    [Required]
    public byte[] Data { get; set; } = Array.Empty<byte>();

    [Required]
    public DateTime UploadedAtUtc { get; set; }
}
