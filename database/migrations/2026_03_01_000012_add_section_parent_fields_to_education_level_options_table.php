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
        $indexExists = static function (string $table, string $indexName): bool {
            return DB::table('information_schema.statistics')
                ->whereRaw('table_schema = database()')
                ->where('table_name', $table)
                ->where('index_name', $indexName)
                ->exists();
        };

        Schema::table('education_level_options', function (Blueprint $table) {
            if (! Schema::hasColumn('education_level_options', 'grade_level_option_id')) {
                $table->foreignId('grade_level_option_id')->nullable()->after('education_level_id')->constrained('education_level_options')->nullOnDelete();
            }

            if (! Schema::hasColumn('education_level_options', 'strand_option_id')) {
                $table->foreignId('strand_option_id')->nullable()->after('grade_level_option_id')->constrained('education_level_options')->nullOnDelete();
            }
        });

        if (! $indexExists('education_level_options', 'edu_level_options_education_level_id_idx')) {
            Schema::table('education_level_options', function (Blueprint $table) {
                $table->index('education_level_id', 'edu_level_options_education_level_id_idx');
            });
        }

        if ($indexExists('education_level_options', 'edu_level_type_name_unique')) {
            Schema::table('education_level_options', function (Blueprint $table) {
                $table->dropUnique('edu_level_type_name_unique');
            });
        }

        if (! $indexExists('education_level_options', 'edu_level_type_name_parent_unique')) {
            Schema::table('education_level_options', function (Blueprint $table) {
                $table->unique(
                    ['education_level_id', 'option_type', 'name', 'grade_level_option_id', 'strand_option_id'],
                    'edu_level_type_name_parent_unique'
                );
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $indexExists = static function (string $table, string $indexName): bool {
            return DB::table('information_schema.statistics')
                ->whereRaw('table_schema = database()')
                ->where('table_name', $table)
                ->where('index_name', $indexName)
                ->exists();
        };

        if ($indexExists('education_level_options', 'edu_level_type_name_parent_unique')) {
            Schema::table('education_level_options', function (Blueprint $table) {
                $table->dropUnique('edu_level_type_name_parent_unique');
            });
        }

        Schema::table('education_level_options', function (Blueprint $table) {
            if (Schema::hasColumn('education_level_options', 'strand_option_id')) {
                $table->dropConstrainedForeignId('strand_option_id');
            }

            if (Schema::hasColumn('education_level_options', 'grade_level_option_id')) {
                $table->dropConstrainedForeignId('grade_level_option_id');
            }
        });

        if ($indexExists('education_level_options', 'edu_level_options_education_level_id_idx')) {
            Schema::table('education_level_options', function (Blueprint $table) {
                $table->dropIndex('edu_level_options_education_level_id_idx');
            });
        }

        if (! $indexExists('education_level_options', 'edu_level_type_name_unique')) {
            Schema::table('education_level_options', function (Blueprint $table) {
                $table->unique(['education_level_id', 'option_type', 'name'], 'edu_level_type_name_unique');
            });
        }
    }
};
