<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\PriorityIndexService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Symfony\Component\HttpFoundation\Response;

class AuthController extends Controller
{
    public function __construct(
        private readonly PriorityIndexService $priorityIndexService,
    ) {}

    public function register(Request $request): JsonResponse
    {
        if (is_string($request->input('email'))) {
            $request->merge([
                'email' => strtolower(trim($request->input('email'))),
            ]);
        }

        /** @var array{full_name: string, email: string, contact_number: string, password: string, barangay: string, sector_type: string} $validated */
        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:120', 'unique:users,email'],
            'contact_number' => ['required', 'string', 'max:20', 'regex:/^(09\d{9}|\+639\d{9})$/'],
            'password' => ['required', 'string', Password::defaults(), 'confirmed'],
            'barangay' => ['required', 'string', 'max:80'],
            'sector_type' => ['required', 'string', Rule::in(User::SECTOR_TYPES)],
        ]);

        $user = User::query()->create([
            'full_name' => $validated['full_name'],
            'email' => $validated['email'],
            'contact_number' => $validated['contact_number'],
            'password_hash' => $validated['password'],
            'barangay' => $validated['barangay'],
            'sector_type' => $validated['sector_type'],
            'role' => 'resident',
        ]);

        Auth::login($user);
        $request->session()->regenerate();

        return response()->json([
            'message' => 'Registration successful.',
            'user' => $this->serializeUser($user),
        ], Response::HTTP_CREATED);
    }

    public function login(Request $request): JsonResponse
    {
        if (is_string($request->input('email'))) {
            $request->merge([
                'email' => strtolower(trim($request->input('email'))),
            ]);
        }

        /** @var array{email: string, password: string, remember?: bool} $validated */
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
        ]);

        $authenticated = Auth::attempt(
            [
                'email' => $validated['email'],
                'password' => $validated['password'],
            ],
            (bool) ($validated['remember'] ?? false),
        );

        if (! $authenticated) {
            return response()->json([
                'message' => 'The provided credentials are incorrect.',
                'errors' => [
                    'email' => ['The provided credentials are incorrect.'],
                ],
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $request->session()->regenerate();
        $user = $request->user();

        if (! $user instanceof User) {
            return response()->json([
                'message' => 'Unable to resolve authenticated user.',
            ], Response::HTTP_INTERNAL_SERVER_ERROR);
        }

        return response()->json([
            'message' => 'Login successful.',
            'user' => $this->serializeUser($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Logged out successfully.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return response()->json([
                'message' => 'Unauthenticated.',
            ], Response::HTTP_UNAUTHORIZED);
        }

        return response()->json([
            'user' => $this->serializeUser($user),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeUser(User $user): array
    {
        return [
            'user_id' => $user->user_id,
            'full_name' => $user->full_name,
            'email' => $user->email,
            'contact_number' => $user->contact_number,
            'barangay' => $user->barangay,
            'sector_type' => $user->sector_type,
            'sector_weight' => $this->priorityIndexService->sectorWeight($user->sector_type),
            'role' => $user->role,
            'created_at' => $user->created_at?->toIso8601String(),
        ];
    }
}
