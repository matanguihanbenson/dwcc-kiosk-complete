<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SystemUsersSeeder extends Seeder
{
    /**
     * Seed system portal users by role.
     */
    public function run(): void
    {
        $users = [
            [
                'firstname' => 'Finance',
                'middlename' => null,
                'lastname' => 'Officer',
                'suffix' => null,
                'id_number' => 'SYS-FIN-001',
                'role' => 'finance',
                'is_active' => true,
                'archived_at' => null,
                'email' => 'finance@dwcc.local',
                'password' => Hash::make('password'),
            ],
            [
                'firstname' => 'System',
                'middlename' => null,
                'lastname' => 'Administrator',
                'suffix' => null,
                'id_number' => 'SYS-ADM-001',
                'role' => 'admin',
                'is_active' => true,
                'archived_at' => null,
                'email' => 'admin@dwcc.local',
                'password' => Hash::make('password'),
            ],
            [
                'firstname' => 'Cashier',
                'middlename' => null,
                'lastname' => 'Staff',
                'suffix' => null,
                'id_number' => 'SYS-CAS-001',
                'role' => 'cashier',
                'is_active' => true,
                'archived_at' => null,
                'email' => 'cashier@dwcc.local',
                'password' => Hash::make('password'),
            ],
        ];

        foreach ($users as $user) {
            User::query()->updateOrCreate(
                ['id_number' => $user['id_number']],
                $user,
            );
        }
    }
}
