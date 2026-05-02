<?php

namespace Tests\Feature\Auth;

use App\Models\Student;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PortalAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_portal_login_screen_can_be_rendered(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
    }

    public function test_system_portal_login_screen_can_be_rendered(): void
    {
        $response = $this->get('/system');

        $response->assertStatus(200);
    }

    public function test_kiosk_login_screen_can_be_rendered(): void
    {
        $response = $this->get('/kiosk');

        $response->assertStatus(200);
    }

    public function test_student_can_authenticate_using_id_number_and_password(): void
    {
        $student = Student::query()->create([
            'firstname' => 'Student',
            'middlename' => null,
            'lastname' => 'One',
            'suffix' => null,
            'id_number' => '20260001',
            'rfid_number' => 'RFID-20260001',
            'password' => 'password',
        ]);

        $response = $this->post('/student/login', [
            'id_number' => $student->id_number,
            'password' => 'password',
        ]);

        $this->assertAuthenticated('student');
        $response->assertRedirect(route('student.home', absolute: false));
    }

    public function test_system_user_can_authenticate_using_id_number_and_password(): void
    {
        $user = User::factory()->create([
            'id_number' => 'SYS-1001',
            'password' => 'password',
        ]);

        $response = $this->post('/system/login', [
            'id_number' => $user->id_number,
            'password' => 'password',
        ]);

        $this->assertAuthenticated('web');
        $response->assertRedirect(route('system.home', absolute: false));
    }

    public function test_kiosk_authenticates_student_by_rfid_number_and_password(): void
    {
        $student = Student::query()->create([
            'firstname' => 'Student',
            'middlename' => null,
            'lastname' => 'Two',
            'suffix' => null,
            'id_number' => '20260002',
            'rfid_number' => 'RFID-20260002',
            'password' => 'password',
        ]);

        $response = $this->post('/kiosk/login', [
            'rfid_number' => $student->rfid_number,
            'password' => 'password',
        ]);

        $this->assertAuthenticated('student');
        $response->assertRedirect(route('kiosk.home', absolute: false));
    }

    public function test_kiosk_logout_redirects_to_kiosk_login(): void
    {
        $student = Student::query()->create([
            'firstname' => 'Student',
            'middlename' => null,
            'lastname' => 'Three',
            'suffix' => null,
            'id_number' => '20260003',
            'rfid_number' => 'RFID-20260003',
            'password' => 'password',
        ]);

        $response = $this->actingAs($student, 'student')->post('/kiosk/logout');

        $this->assertGuest('student');
        $response->assertRedirect(route('kiosk.login', absolute: false));
    }
}
