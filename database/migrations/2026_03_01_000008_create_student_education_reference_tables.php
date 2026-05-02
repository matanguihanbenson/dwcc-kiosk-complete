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
        if (! Schema::hasTable('education_levels')) {
            Schema::create('education_levels', function (Blueprint $table) {
                $table->id();
                $table->string('code')->unique();
                $table->string('name')->unique();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('education_level_options')) {
            Schema::create('education_level_options', function (Blueprint $table) {
                $table->id();
                $table->foreignId('education_level_id')->constrained('education_levels')->cascadeOnDelete();
                $table->enum('option_type', ['year_level', 'grade_level', 'strand', 'section']);
                $table->string('name');
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestamps();

                $table->unique(['education_level_id', 'option_type', 'name'], 'edu_level_type_name_unique');
            });
        }

        if (! Schema::hasTable('colleges')) {
            Schema::create('colleges', function (Blueprint $table) {
                $table->id();
                $table->string('name')->unique();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('programs')) {
            Schema::create('programs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('college_id')->constrained('colleges')->cascadeOnDelete();
                $table->string('name');
                $table->timestamps();

                $table->unique(['college_id', 'name']);
            });
        }

        $now = now();

        $educationLevels = [
            ['code' => 'college', 'name' => 'College'],
            ['code' => 'elementary', 'name' => 'Basic Education - Elementary'],
            ['code' => 'junior_high', 'name' => 'Basic Education - Junior High School'],
            ['code' => 'senior_high', 'name' => 'Basic Education - Senior High School'],
        ];

        foreach ($educationLevels as $level) {
            DB::table('education_levels')->updateOrInsert(
                ['code' => $level['code']],
                ['name' => $level['name'], 'updated_at' => $now, 'created_at' => $now]
            );
        }

        $levelsByCode = DB::table('education_levels')->pluck('id', 'code');

        $insertOption = function (string $levelCode, string $type, array $values) use ($levelsByCode, $now) {
            $levelId = $levelsByCode[$levelCode] ?? null;

            if (! $levelId) {
                return;
            }

            foreach ($values as $index => $value) {
                DB::table('education_level_options')->updateOrInsert(
                    [
                        'education_level_id' => $levelId,
                        'option_type' => $type,
                        'name' => $value,
                    ],
                    [
                        'sort_order' => $index + 1,
                        'updated_at' => $now,
                        'created_at' => $now,
                    ]
                );
            }
        };

        $insertOption('college', 'year_level', ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year']);
        $insertOption('elementary', 'grade_level', ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6']);
        $insertOption('junior_high', 'grade_level', ['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10']);
        $insertOption('senior_high', 'grade_level', ['Grade 11', 'Grade 12']);
        $insertOption('senior_high', 'strand', ['STEM', 'ABM', 'HUMSS', 'GAS', 'TVL']);

        $sections = ['Section A', 'Section B', 'Section C'];
        $insertOption('elementary', 'section', $sections);
        $insertOption('junior_high', 'section', $sections);
        $insertOption('senior_high', 'section', $sections);

        $colleges = [
            'School of Business and Accountancy',
            'School of Computer Studies',
            'School of Education and Liberal Arts',
        ];

        foreach ($colleges as $collegeName) {
            DB::table('colleges')->updateOrInsert(
                ['name' => $collegeName],
                ['updated_at' => $now, 'created_at' => $now]
            );
        }

        $collegeIds = DB::table('colleges')->pluck('id', 'name');

        $programs = [
            'School of Business and Accountancy' => [
                'Bachelor of Science in Accountancy',
                'Bachelor of Science in Business Administration',
            ],
            'School of Computer Studies' => [
                'Bachelor of Science in Information Technology',
                'Bachelor of Science in Computer Science',
            ],
            'School of Education and Liberal Arts' => [
                'Bachelor of Elementary Education',
                'Bachelor of Secondary Education',
            ],
        ];

        foreach ($programs as $collegeName => $programList) {
            $collegeId = $collegeIds[$collegeName] ?? null;

            if (! $collegeId) {
                continue;
            }

            foreach ($programList as $programName) {
                DB::table('programs')->updateOrInsert(
                    [
                        'college_id' => $collegeId,
                        'name' => $programName,
                    ],
                    [
                        'updated_at' => $now,
                        'created_at' => $now,
                    ]
                );
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('programs');
        Schema::dropIfExists('colleges');
        Schema::dropIfExists('education_level_options');
        Schema::dropIfExists('education_levels');
    }
};
