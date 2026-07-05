using FloodAssessment.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FloodAssessment.Api.Controllers;

[ApiController]
[Route("api/photos")]
public class PhotosController : ControllerBase
{
    private readonly AppDbContext _db;

    public PhotosController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/photos/{id} - raw image bytes, used directly as an <img> src.
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetPhoto(Guid id)
    {
        var photo = await _db.Photos.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id);
        if (photo is null) return NotFound();

        return File(photo.Data, photo.ContentType, photo.FileName);
    }
}
