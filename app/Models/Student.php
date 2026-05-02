<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class Student extends Authenticatable
{
    use HasFactory, Notifiable;

    protected $fillable = [
        'firstname',
        'middlename',
        'lastname',
        'suffix',
        'id_number',
        'email',
        'rfid_number',
        'smart_card_status',
        'education_level_id',
        'college_id',
        'program_id',
        'year_level_option_id',
        'grade_level_option_id',
        'strand_option_id',
        'section_option_id',
        'is_active',
        'archived_at',
        'password',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'archived_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    protected function getNameAttribute(): string
    {
        return trim(implode(' ', array_filter([
            $this->firstname,
            $this->middlename,
            $this->lastname,
            $this->suffix,
        ])));
    }

    public function educationLevel(): BelongsTo
    {
        return $this->belongsTo(EducationLevel::class);
    }

    public function college(): BelongsTo
    {
        return $this->belongsTo(College::class);
    }

    public function program(): BelongsTo
    {
        return $this->belongsTo(Program::class);
    }

    public function yearLevelOption(): BelongsTo
    {
        return $this->belongsTo(EducationLevelOption::class, 'year_level_option_id');
    }

    public function gradeLevelOption(): BelongsTo
    {
        return $this->belongsTo(EducationLevelOption::class, 'grade_level_option_id');
    }

    public function strandOption(): BelongsTo
    {
        return $this->belongsTo(EducationLevelOption::class, 'strand_option_id');
    }

    public function sectionOption(): BelongsTo
    {
        return $this->belongsTo(EducationLevelOption::class, 'section_option_id');
    }

    public function assessments(): HasMany
    {
        return $this->hasMany(StudentAssessment::class);
    }
}
