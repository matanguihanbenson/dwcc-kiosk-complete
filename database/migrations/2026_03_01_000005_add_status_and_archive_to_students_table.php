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
            if (! Schema::hasColumn('students', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('rfid_number');
            }

            if (! Schema::hasColumn('students', 'archived_at')) {
                $table->timestamp('archived_at')->nullable()->after('is_active');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('students', function (Blueprint $table) {
            if (Schema::hasColumn('students', 'archived_at')) {
                $table->dropColumn('archived_at');
            }

            if (Schema::hasColumn('students', 'is_active')) {
                $table->dropColumn('is_active');
            }
        });
    }
};
