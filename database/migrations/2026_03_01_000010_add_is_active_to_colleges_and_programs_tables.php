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
        Schema::table('colleges', function (Blueprint $table) {
            if (! Schema::hasColumn('colleges', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('name');
            }
        });

        Schema::table('programs', function (Blueprint $table) {
            if (! Schema::hasColumn('programs', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('name');
            }
        });

        DB::table('colleges')->whereNull('is_active')->update(['is_active' => true]);
        DB::table('programs')->whereNull('is_active')->update(['is_active' => true]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('programs', function (Blueprint $table) {
            if (Schema::hasColumn('programs', 'is_active')) {
                $table->dropColumn('is_active');
            }
        });

        Schema::table('colleges', function (Blueprint $table) {
            if (Schema::hasColumn('colleges', 'is_active')) {
                $table->dropColumn('is_active');
            }
        });
    }
};
