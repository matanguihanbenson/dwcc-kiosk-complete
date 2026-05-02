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
        Schema::table('students', function (Blueprint $table) {
            if (! Schema::hasColumn('students', 'education_level_id')) {
                $table->foreignId('education_level_id')->nullable()->after('rfid_number')->constrained('education_levels')->nullOnDelete();
            }

            if (! Schema::hasColumn('students', 'college_id')) {
                $table->foreignId('college_id')->nullable()->after('education_level_id')->constrained('colleges')->nullOnDelete();
            }

            if (! Schema::hasColumn('students', 'program_id')) {
                $table->foreignId('program_id')->nullable()->after('college_id')->constrained('programs')->nullOnDelete();
            }

            if (! Schema::hasColumn('students', 'year_level_option_id')) {
                $table->foreignId('year_level_option_id')->nullable()->after('program_id')->constrained('education_level_options')->nullOnDelete();
            }

            if (! Schema::hasColumn('students', 'grade_level_option_id')) {
                $table->foreignId('grade_level_option_id')->nullable()->after('year_level_option_id')->constrained('education_level_options')->nullOnDelete();
            }

            if (! Schema::hasColumn('students', 'strand_option_id')) {
                $table->foreignId('strand_option_id')->nullable()->after('grade_level_option_id')->constrained('education_level_options')->nullOnDelete();
            }

            if (! Schema::hasColumn('students', 'section_option_id')) {
                $table->foreignId('section_option_id')->nullable()->after('strand_option_id')->constrained('education_level_options')->nullOnDelete();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('students', function (Blueprint $table) {
            if (Schema::hasColumn('students', 'section_option_id')) {
                $table->dropConstrainedForeignId('section_option_id');
            }

            if (Schema::hasColumn('students', 'strand_option_id')) {
                $table->dropConstrainedForeignId('strand_option_id');
            }

            if (Schema::hasColumn('students', 'grade_level_option_id')) {
                $table->dropConstrainedForeignId('grade_level_option_id');
            }

            if (Schema::hasColumn('students', 'year_level_option_id')) {
                $table->dropConstrainedForeignId('year_level_option_id');
            }

            if (Schema::hasColumn('students', 'program_id')) {
                $table->dropConstrainedForeignId('program_id');
            }

            if (Schema::hasColumn('students', 'college_id')) {
                $table->dropConstrainedForeignId('college_id');
            }

            if (Schema::hasColumn('students', 'education_level_id')) {
                $table->dropConstrainedForeignId('education_level_id');
            }
        });
    }
};
