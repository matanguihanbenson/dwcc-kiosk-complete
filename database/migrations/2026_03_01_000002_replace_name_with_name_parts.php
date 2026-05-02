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
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'firstname')) {
                $table->string('firstname')->nullable()->after('id');
            }

            if (! Schema::hasColumn('users', 'middlename')) {
                $table->string('middlename')->nullable()->after('firstname');
            }

            if (! Schema::hasColumn('users', 'lastname')) {
                $table->string('lastname')->nullable()->after('middlename');
            }

            if (! Schema::hasColumn('users', 'suffix')) {
                $table->string('suffix')->nullable()->after('lastname');
            }
        });

        if (Schema::hasColumn('users', 'name')) {
            DB::table('users')
                ->whereNull('firstname')
                ->update([
                    'firstname' => DB::raw('name'),
                    'lastname' => '',
                ]);

            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('name');
            });
        }

        Schema::table('students', function (Blueprint $table) {
            if (! Schema::hasColumn('students', 'firstname')) {
                $table->string('firstname')->nullable()->after('id');
            }

            if (! Schema::hasColumn('students', 'middlename')) {
                $table->string('middlename')->nullable()->after('firstname');
            }

            if (! Schema::hasColumn('students', 'lastname')) {
                $table->string('lastname')->nullable()->after('middlename');
            }

            if (! Schema::hasColumn('students', 'suffix')) {
                $table->string('suffix')->nullable()->after('lastname');
            }
        });

        if (Schema::hasColumn('students', 'name')) {
            DB::table('students')
                ->whereNull('firstname')
                ->update([
                    'firstname' => DB::raw('name'),
                    'lastname' => '',
                ]);

            Schema::table('students', function (Blueprint $table) {
                $table->dropColumn('name');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'name')) {
                $table->string('name')->nullable()->after('id');
            }
        });

        DB::table('users')->update([
            'name' => DB::raw("TRIM(CONCAT(firstname, ' ', IFNULL(middlename, ''), ' ', lastname, ' ', IFNULL(suffix, '')))")
        ]);

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'firstname')) {
                $table->dropColumn(['firstname', 'middlename', 'lastname', 'suffix']);
            }
        });

        Schema::table('students', function (Blueprint $table) {
            if (! Schema::hasColumn('students', 'name')) {
                $table->string('name')->nullable()->after('id');
            }
        });

        DB::table('students')->update([
            'name' => DB::raw("TRIM(CONCAT(firstname, ' ', IFNULL(middlename, ''), ' ', lastname, ' ', IFNULL(suffix, '')))")
        ]);

        Schema::table('students', function (Blueprint $table) {
            if (Schema::hasColumn('students', 'firstname')) {
                $table->dropColumn(['firstname', 'middlename', 'lastname', 'suffix']);
            }
        });
    }
};
