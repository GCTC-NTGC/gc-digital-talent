<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // to reset the database before running this, run `php artisan migrate:fresh`

        $this->call([
            // standard platform data
            RolePermissionSeeder::class,
            ClassificationSeeder::class,
            DepartmentSeeder::class,
            GenericJobTitleSeeder::class,
            SkillFamilySeeder::class,
            SkillSeeder::class,
            CommunitySeeder::class,
            WorkStreamSeeder::class,
            DevelopmentProgramSeeder::class,
            LocationSeeder::class,
            JobPosterTemplateSeeder::class,

            // convenient test data
            CommunityTestSeeder::class,
            TalentNominationEventTestSeeder::class,
            UserTestSeeder::class,
            TalentNominationTestSeeder::class,
            PoolTestSeeder::class,
            PoolCandidateTestSeeder::class,
            AssessmentResultTestSeeder::class,
            TrainingOpportunityTestSeeder::class,
            EmployeeProfileTalentNominationTestSeeder::class,
            TalentCoordinatorNominationTestSeeder::class,
            TalentRequestTestSeeder::class,

            // random data to fill it out
            PoolRandomSeeder::class,
            UserRandomSeeder::class,
            // AssessmentResultRandomSeeder::class,
            TalentRequestRandomSeeder::class,
            TrainingOpportunityRandomSeeder::class,
            CommunityRandomSeeder::class,
        ]);
    }
}
