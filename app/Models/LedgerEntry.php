<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LedgerEntry extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'assessment_id',
        'transaction_id',
        'entry_date',
        'or_number',
        'entry_type',
        'description',
        'assessment_amount',
        'payment_amount',
        'running_balance',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'entry_date' => 'date',
            'assessment_amount' => 'decimal:2',
            'payment_amount' => 'decimal:2',
            'running_balance' => 'decimal:2',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }
}
