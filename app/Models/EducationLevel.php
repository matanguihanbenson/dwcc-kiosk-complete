<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EducationLevel extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
    ];

    public function options(): HasMany
    {
        return $this->hasMany(EducationLevelOption::class);
    }
}
