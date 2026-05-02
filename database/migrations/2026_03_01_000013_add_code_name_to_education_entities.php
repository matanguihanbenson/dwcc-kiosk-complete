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
        Schema::table('colleges', function (Blueprint $table) {
            if (! Schema::hasColumn('colleges', 'code_name')) {
                $table->string('code_name', 50)->nullable()->after('name');
                $table->unique('code_name', 'colleges_code_name_unique');
            }
        });

        Schema::table('programs', function (Blueprint $table) {
            if (! Schema::hasColumn('programs', 'code_name')) {
                $table->string('code_name', 50)->nullable()->after('name');
                $table->unique(['college_id', 'code_name'], 'programs_college_code_name_unique');
            }
        });

        Schema::table('education_level_options', function (Blueprint $table) {
            if (! Schema::hasColumn('education_level_options', 'code_name')) {
                $table->string('code_name', 50)->nullable()->after('name');
                $table->unique(['education_level_id', 'option_type', 'code_name'], 'edu_level_type_code_name_unique');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('education_level_options', function (Blueprint $table) {
            if (Schema::hasColumn('education_level_options', 'code_name')) {
                $table->dropUnique('edu_level_type_code_name_unique');
                $table->dropColumn('code_name');
            }
        });

        Schema::table('programs', function (Blueprint $table) {
            if (Schema::hasColumn('programs', 'code_name')) {
                $table->dropUnique('programs_college_code_name_unique');
                $table->dropColumn('code_name');
            }
        });

        Schema::table('colleges', function (Blueprint $table) {
            if (Schema::hasColumn('colleges', 'code_name')) {
                $table->dropUnique('colleges_code_name_unique');
                $table->dropColumn('code_name');
            }
        });
    }
};
