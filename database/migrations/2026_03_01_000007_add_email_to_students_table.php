<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('students', 'email')) {
            Schema::table('students', function (Blueprint $table) {
                $table->string('email')->nullable()->after('id_number');
            });
        }

        $usedEmails = DB::table('students')
            ->whereNotNull('email')
            ->pluck('email')
            ->map(static fn ($email) => Str::lower((string) $email))
            ->all();

        $taken = array_fill_keys($usedEmails, true);

        DB::table('students')
            ->select(['id', 'firstname', 'lastname', 'email'])
            ->orderBy('id')
            ->get()
            ->each(function ($student) use (&$taken) {
                if (! empty($student->email)) {
                    return;
                }

                $base = Str::of((string) $student->firstname)
                    ->trim()
                    ->lower()
                    ->replaceMatches('/[^a-z0-9]+/i', '.')->trim('.')
                    ->value();

                $last = Str::of((string) $student->lastname)
                    ->trim()
                    ->lower()
                    ->replaceMatches('/[^a-z0-9]+/i', '.')->trim('.')
                    ->value();

                $localPart = trim("{$base}.{$last}", '.');

                if ($localPart === '') {
                    $localPart = 'student';
                }

                $candidate = "{$localPart}@dwcc.edu.ph";
                $counter = 2;

                while (isset($taken[Str::lower($candidate)])) {
                    $candidate = "{$localPart}{$counter}@dwcc.edu.ph";
                    $counter++;
                }

                $taken[Str::lower($candidate)] = true;

                DB::table('students')
                    ->where('id', $student->id)
                    ->update(['email' => $candidate]);
            });

        Schema::table('students', function (Blueprint $table) {
            $table->unique('email');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasColumn('students', 'email')) {
            return;
        }

        Schema::table('students', function (Blueprint $table) {
            $table->dropUnique('students_email_unique');
            $table->dropColumn('email');
        });
    }
};
