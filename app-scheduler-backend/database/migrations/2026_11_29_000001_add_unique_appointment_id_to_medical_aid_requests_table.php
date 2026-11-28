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
        Schema::table('medical_aid_requests', function (Blueprint $table) {
            $table->unique('appointment_id', 'uq_medical_aid_appointment_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('medical_aid_requests', function (Blueprint $table) {
            $table->dropUnique('uq_medical_aid_appointment_id');
        });
    }
};
