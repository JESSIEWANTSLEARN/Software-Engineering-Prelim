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
        Schema::create('appointments', function (Blueprint $table) {
            $table->id('appointment_id');
            $table->string('reference_code', 20)->unique();
            $table->foreignId('patient_id')->constrained('users', 'user_id')->cascadeOnDelete();
            $table->foreignId('service_id')->constrained('health_services', 'service_id');
            $table->date('appointment_date');
            $table->enum('urgency_level', ['routine', 'urgent_referral', 'animal_bite_day0'])->default('routine');
            $table->unsignedInteger('priority_score')->default(10);
            $table->string('patient_notes', 255)->nullable();
            $table->enum('status', ['confirmed', 'completed', 'no_show', 'cancelled'])->default('confirmed');
            $table->timestamps();

            $table->index(['service_id', 'appointment_date', 'status'], 'idx_service_date_status');
            $table->index(['appointment_date', 'priority_score', 'created_at'], 'idx_daily_priority_queue');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('appointments');
    }
};
