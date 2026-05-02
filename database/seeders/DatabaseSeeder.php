<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            SystemUsersSeeder::class,
        ]);

        User::factory()->create([
            'firstname' => 'Test',
            'middlename' => null,
            'lastname' => 'User',
            'suffix' => null,
            'id_number' => 'SYS-TST-001',
            'role' => 'admin',
            'is_active' => true,
            'archived_at' => null,
            'email' => 'test@example.com',
        ]);
    }
}
