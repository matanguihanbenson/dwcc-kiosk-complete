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
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('type');
            $table->decimal('amount', 12, 2);
            $table->string('direction');
            $table->string('status');
            $table->string('reference_id')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->string('paymongo_checkout_session_id')->nullable();
            $table->string('paymongo_payment_intent_id')->nullable();
            $table->string('paymongo_payment_id')->nullable();

            $table->index(['user_id', 'created_at']);
            $table->index(['type', 'created_at']);
            $table->index(['direction', 'created_at']);
            $table->index(['status', 'created_at']);
            $table->index('reference_id');
            $table->index('paymongo_checkout_session_id');
            $table->index('paymongo_payment_intent_id');
            $table->index('paymongo_payment_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};
