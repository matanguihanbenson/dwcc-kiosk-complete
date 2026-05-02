<?php

namespace App\Support;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;

class SystemAuditLogger
{
    public static function record(
        Request $request,
        ?User $admin,
        string $action,
        string $description,
        ?string $targetType = null,
        ?int $targetId = null,
        array $metadata = []
    ): void {
        if (! $admin || ! in_array($admin->role, ['admin', 'finance', 'cashier'], true)) {
            return;
        }

        AuditLog::create([
            'admin_user_id' => $admin->id,
            'admin_name' => $admin->name,
            'admin_role' => $admin->role,
            'action' => $action,
            'description' => $description,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'metadata' => empty($metadata) ? null : $metadata,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'created_at' => now(),
        ]);
    }
}
