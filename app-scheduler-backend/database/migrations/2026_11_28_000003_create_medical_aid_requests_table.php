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
        Schema::create('medical_aid_requests', function (Blueprint $table) {
            $table->id('aid_id');
            $table->foreignId('appointment_id')->constrained('appointments', 'appointment_id')->cascadeOnDelete();
            $table->enum('assistance_type', ['diagnostic_fee_waiver', 'medicine_assistance', 'hospital_bill_aid']);
            $table->boolean('has_valid_id')->default(false);
            $table->boolean('has_barangay_indigency')->default(false);
            $table->boolean('has_medical_abstract')->default(false);
            $table->string('staff_remarks', 255)->nullable();
            $table->enum('aid_status', ['pending_review', 'verified_approved', 'incomplete_docs'])->default('pending_review');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('medical_aid_requests');
    }
};
