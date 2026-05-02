<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('student_assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('cashier_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('fee_type');
            $table->decimal('amount', 12, 2);
            $table->string('school_year')->nullable();
            $table->string('term')->nullable();
            $table->text('description')->nullable();
            $table->timestamps();

            $table->index(['student_id', 'created_at']);
            $table->index(['cashier_user_id', 'created_at']);
            $table->index(['fee_type', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_assessments');
    }
};
