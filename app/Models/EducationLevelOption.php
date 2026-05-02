<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EducationLevelOption extends Model
{
    use HasFactory;

    protected $fillable = [
        'education_level_id',
        'grade_level_option_id',
        'strand_option_id',
        'option_type',
        'name',
        'code_name',
        'is_active',
        'sort_order',
    ];

    public function educationLevel(): BelongsTo
    {
        return $this->belongsTo(EducationLevel::class);
    }

    public function gradeLevelOption(): BelongsTo
    {
        return $this->belongsTo(self::class, 'grade_level_option_id');
    }

    public function strandOption(): BelongsTo
    {
        return $this->belongsTo(self::class, 'strand_option_id');
    }

    public function sectionOptions(): HasMany
    {
        return $this->hasMany(self::class, 'grade_level_option_id');
    }
}
