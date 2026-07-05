using FloodAssessment.Api.Data;
using FloodAssessment.Api.Dtos;
using FloodAssessment.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FloodAssessment.Api.Controllers;

[ApiController]
[Route("api/assessments")]
public class AssessmentsController : ControllerBase
{
    private readonly AppDbContext _db;

    public AssessmentsController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/assessments
    [HttpGet]
    public async Task<ActionResult<List<AssessmentResponseDto>>> GetAll()
    {
        var assessments = await _db.Assessments
            .Include(a => a.Photos)
            .OrderByDescending(a => a.CapturedAtUtc)
            .ToListAsync();

        return assessments.Select(AssessmentResponseDto.FromEntity).ToList();
    }

    // GET /api/assessments/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AssessmentResponseDto>> GetById(Guid id)
    {
        var assessment = await _db.Assessments
            .Include(a => a.Photos)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (assessment is null) return NotFound();

        return AssessmentResponseDto.FromEntity(assessment);
    }

    // PUT /api/assessments/{id}
    // Create-or-update keyed on the client-generated Id. Safe to retry: the mobile
    // client calls this every time it syncs a locally-captured record, whether or
    // not a previous attempt partially succeeded.
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<AssessmentResponseDto>> Upsert(Guid id, AssessmentUpsertDto dto)
    {
        var existing = await _db.Assessments
            .Include(a => a.Photos)
            .FirstOrDefaultAsync(a => a.Id == id);

        var nowUtc = DateTime.UtcNow;

        if (existing is null)
        {
            var assessment = new Assessment
            {
                Id = id,
                Latitude = dto.Latitude,
                Longitude = dto.Longitude,
                Address = dto.Address,
                Condition = dto.Condition,
                TotalChickens = dto.TotalChickens,
                AssessorName = dto.AssessorName,
                Notes = dto.Notes,
                CapturedAtUtc = dto.CapturedAtUtc,
                SyncedAtUtc = nowUtc,
                UpdatedAtUtc = nowUtc
            };
            _db.Assessments.Add(assessment);
            await _db.SaveChangesAsync();

            return CreatedAtAction(nameof(GetById), new { id = assessment.Id }, AssessmentResponseDto.FromEntity(assessment));
        }

        existing.Latitude = dto.Latitude;
        existing.Longitude = dto.Longitude;
        existing.Address = dto.Address;
        existing.Condition = dto.Condition;
        existing.TotalChickens = dto.TotalChickens;
        existing.AssessorName = dto.AssessorName;
        existing.Notes = dto.Notes;
        existing.CapturedAtUtc = dto.CapturedAtUtc;
        existing.UpdatedAtUtc = nowUtc;

        await _db.SaveChangesAsync();

        return AssessmentResponseDto.FromEntity(existing);
    }

    // POST /api/assessments/{id}/photos
    // Photos upload independently of the parent record so a dropped connection only
    // has to retry the photos that didn't make it, not the whole assessment again.
    //
    // The form fields are bound via a single model (rather than separate [FromForm]
    // parameters) because Swashbuckle can't generate a Swagger operation for an
    // action that mixes an explicit [FromForm] primitive with an implicitly-bound
    // IFormFile - see
    // https://github.com/domaindrivendev/Swashbuckle.AspNetCore/tree/master/docs/configure-and-customize-swaggergen.md#handle-forms-and-file-uploads
    [HttpPost("{id:guid}/photos")]
    [RequestSizeLimit(50_000_000)]
    public async Task<ActionResult<PhotoSummaryDto>> UploadPhoto(Guid id, [FromForm] PhotoUploadRequest request)
    {
        var assessmentExists = await _db.Assessments.AnyAsync(a => a.Id == id);
        if (!assessmentExists) return NotFound($"Assessment {id} not found. Sync the assessment before uploading its photos.");

        if (request.File.Length == 0) return BadRequest("Empty file.");

        var existingPhoto = await _db.Photos.FirstOrDefaultAsync(p => p.Id == request.PhotoId);
        if (existingPhoto is not null)
        {
            // Already uploaded in a previous attempt - idempotent no-op.
            return Ok(new PhotoSummaryDto
            {
                Id = existingPhoto.Id,
                FileName = existingPhoto.FileName,
                ContentType = existingPhoto.ContentType,
                UploadedAtUtc = existingPhoto.UploadedAtUtc
            });
        }

        using var ms = new MemoryStream();
        await request.File.CopyToAsync(ms);

        var photo = new Photo
        {
            Id = request.PhotoId,
            AssessmentId = id,
            FileName = request.File.FileName,
            ContentType = request.File.ContentType,
            Data = ms.ToArray(),
            UploadedAtUtc = DateTime.UtcNow
        };

        _db.Photos.Add(photo);
        await _db.SaveChangesAsync();

        return Ok(new PhotoSummaryDto
        {
            Id = photo.Id,
            FileName = photo.FileName,
            ContentType = photo.ContentType,
            UploadedAtUtc = photo.UploadedAtUtc
        });
    }
}

public class PhotoUploadRequest
{
    public Guid PhotoId { get; set; }
    public IFormFile File { get; set; } = null!;
}
