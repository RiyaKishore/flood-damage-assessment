using FloodAssessment.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FloodAssessment.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Assessment> Assessments => Set<Assessment>();
    public DbSet<Photo> Photos => Set<Photo>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Assessment>(entity =>
        {
            entity.HasIndex(a => a.SyncedAtUtc);
            entity.Property(a => a.Condition).HasConversion<string>().HasMaxLength(20);

            entity.HasMany(a => a.Photos)
                .WithOne(p => p.Assessment)
                .HasForeignKey(p => p.AssessmentId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Photo>(entity =>
        {
            entity.HasIndex(p => p.AssessmentId);
        });
    }
}
