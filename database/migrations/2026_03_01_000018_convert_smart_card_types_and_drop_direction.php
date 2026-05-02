<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::table('smart_card_transactions')
            ->where('direction', 'debit')
            ->update(['category' => 'payment']);

        DB::table('smart_card_transactions')
            ->where('direction', 'credit')
            ->update(['category' => 'top_up']);

        DB::table('smart_card_transactions')
            ->where('category', 'loading')
            ->update(['category' => 'top_up']);

        Schema::table('smart_card_transactions', function (Blueprint $table) {
            $table->dropIndex(['direction', 'created_at']);
            $table->dropColumn('direction');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('smart_card_transactions', function (Blueprint $table) {
            $table->string('direction')->default('credit')->after('amount');
            $table->index(['direction', 'created_at']);
        });

        DB::table('smart_card_transactions')
            ->where('category', 'payment')
            ->update(['direction' => 'debit']);

        DB::table('smart_card_transactions')
            ->whereIn('category', ['top_up', 'loading'])
            ->update(['direction' => 'credit']);
    }
};
