using System.ComponentModel.DataAnnotations;

namespace FloodAssessment.Api.Models;

// Id is generated on the device at capture time (not by the server). This lets the
// mobile client create a fully-formed record while offline and safely retry the
// upload later without ever creating a duplicate row - the PUT endpoint is a
// create-or-update keyed on this Id.
public class Assessment
{
    [Key]
    public Guid Id { get; set; }

    [Required]
    public double Latitude { get; set; }

    [Required]
    public double Longitude { get; set; }

    [Required]
    [MaxLength(500)]
    public string Address { get; set; } = string.Empty;

    [Required]
    public FarmCondition Condition { get; set; }

    [Required]
    [Range(0, int.MaxValue)]
    public int TotalChickens { get; set; }

    [MaxLength(200)]
    public string? AssessorName { get; set; }

    [MaxLength(2000)]
    public string? Notes { get; set; }

    // When the assessor actually captured the data in the field (device local time, sent as UTC).
    // Distinct from SyncedAtUtc because the two can be hours/days apart with no connectivity.
    [Required]
    public DateTime CapturedAtUtc { get; set; }

    // When the server first received this record. Set once, never overwritten by later retries.
    [Required]
    public DateTime SyncedAtUtc { get; set; }

    // Last time this row was updated by a client PUT (covers edits made before initial sync).
    [Required]
    public DateTime UpdatedAtUtc { get; set; }

    public ICollection<Photo> Photos { get; set; } = new List<Photo>();
}
