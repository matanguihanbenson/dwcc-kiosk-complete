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
        Schema::table('education_level_options', function (Blueprint $table) {
            if (! Schema::hasColumn('education_level_options', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('name');
            }
        });

        DB::table('education_level_options')->whereNull('is_active')->update(['is_active' => true]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('education_level_options', function (Blueprint $table) {
            if (Schema::hasColumn('education_level_options', 'is_active')) {
                $table->dropColumn('is_active');
            }
        });
    }
};
