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
        Schema::table('student_assessments', function (Blueprint $table) {
            if (! Schema::hasColumn('student_assessments', 'year_level_snapshot')) {
                $table->string('year_level_snapshot')->nullable()->after('term');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('student_assessments', function (Blueprint $table) {
            if (Schema::hasColumn('student_assessments', 'year_level_snapshot')) {
                $table->dropColumn('year_level_snapshot');
            }
        });
    }
};
