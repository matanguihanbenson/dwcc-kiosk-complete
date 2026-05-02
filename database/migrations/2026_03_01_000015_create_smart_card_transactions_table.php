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
        Schema::create('smart_card_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('cashier_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('reference_number')->unique();
            $table->decimal('amount', 12, 2);
            $table->string('student_id_number');
            $table->string('student_name');
            $table->string('cashier_id_number');
            $table->string('cashier_name');
            $table->text('loading_details')->nullable();
            $table->text('accountability_details')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['student_id', 'created_at']);
            $table->index(['cashier_user_id', 'created_at']);
            $table->index(['student_id_number', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('smart_card_transactions');
    }
};
