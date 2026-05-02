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
        Schema::table('smart_card_transactions', function (Blueprint $table) {
            $table->dropColumn(['loading_details', 'accountability_details']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('smart_card_transactions', function (Blueprint $table) {
            $table->text('loading_details')->nullable();
            $table->text('accountability_details')->nullable();
        });
    }
};
