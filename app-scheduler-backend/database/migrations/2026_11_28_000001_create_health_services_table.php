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
        Schema::create('health_services', function (Blueprint $table) {
            $table->id('service_id');
            $table->string('service_name', 100)->unique();
            $table->enum('service_category', ['diagnostics', 'vaccination', 'medical_aid']);
            $table->unsignedInteger('daily_capacity')->default(30);
            $table->text('requirements_note');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('health_services');
    }
};
