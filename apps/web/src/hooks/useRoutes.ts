import { useIntl } from "react-intl";

import type { Locales } from "@gc-digital-talent/i18n";
import { getLocale } from "@gc-digital-talent/i18n";

import type { PageSectionId as ApplicantDashboardSectionId } from "~/constants/sections/applicantDashboard";
import type { PageSectionId as UserProfilePageSectionId } from "~/constants/sections/userProfile";
import type { ExperienceType } from "~/types/experience";

const createSearchQuery = (parameters: Map<string, string>): string => {
  if (parameters.size === 0) return "";

  const keyValuePairStrings = Array.from(
    parameters,
    ([key, value]) => `${key}=${value}`,
  );
  return `?${keyValuePairStrings.join("&")}`;
};

const experienceTypeSlugs: Record<ExperienceType, string> = {
  work: "work-experience",
  education: "education-or-certificate",
  community: "community-participation",
  personal: "personal-learning",
  award: "award-or-recognition",
};

const getRoutes = (lang: Locales) => {
  const baseUrl = `/${lang}`;
  const adminUrl = [baseUrl, "admin"].join("/");
  const applicantUrl = [baseUrl, "applicant"].join("/");
  const managerUrl = [baseUrl, "manager"].join("/");
  const communityUrl = [baseUrl, "community"].join("/");
  const showcase = [applicantUrl, "skills", "showcase"].join("/");
  const communitiesUrl = [baseUrl, "communities"].join("/");

  return {
    // Main Routes
    home: () => baseUrl,
    notFound: () => [baseUrl, "404"].join("/"),
    support: () => [baseUrl, "support"].join("/"),
    search: () => [baseUrl, "search"].join("/"),
    request: () => [baseUrl, "search", "request"].join("/"),
    requestConfirmation: (requestId: string) =>
      [baseUrl, "search", "request", requestId].join("/"),
    register: () => [baseUrl, "register-info"].join("/"),
    login: () => [baseUrl, "login-info"].join("/"),
    loggedOut: () => [baseUrl, "logged-out"].join("/"),
    userDeleted: () => [baseUrl, "user-deleted"].join("/"),
    registrationAccount: () => [baseUrl, "registration", "account"].join("/"),
    registrationExperience: (opts?: {
      from?: string;
      isEmployee?: boolean;
    }) => {
      const searchParams = new Map<string, string>();
      if (opts?.from) {
        searchParams.set("from", opts.from);
      }
      if (typeof opts?.isEmployee == "boolean") {
        searchParams.set("isEmployee", opts.isEmployee.toString());
      }

      return (
        [baseUrl, "registration", "experience"].join("/") +
        createSearchQuery(searchParams)
      );
    },
    termsAndConditions: () => [baseUrl, "terms-and-conditions"].join("/"),
    privacyPolicy: () => [baseUrl, "privacy-policy"].join("/"),
    accessibility: () => [baseUrl, "accessibility-statement"].join("/"),
    executive: () => [baseUrl, "executive"].join("/"),
    skills: () => [baseUrl, "skills"].join("/"),
    inclusivityEquity: () => [baseUrl, "inclusivity-equity"].join("/"),
    professionalHRResources: () => `${baseUrl}/hr/resources`,
    primeMinistersInnovationFellowsProgram: () =>
      [baseUrl, "prime-ministers-innovation-fellows-program"].join("/"),

    // Applicant
    applicantDashboard: (section?: ApplicantDashboardSectionId) => {
      const fragment = section ? `#${section}` : "";
      return applicantUrl + fragment;
    },
    applications: () => [applicantUrl, "applications"].join("/"),

    // Admin
    adminDashboard: () => adminUrl,

    // Admin - Communities
    communityDashboard: () => communityUrl,
    communityTable: () => [adminUrl, "communities"].join("/"),
    communityCreate: () => [adminUrl, "communities", "create"].join("/"),
    communityView: (communityId: string) =>
      [adminUrl, "communities", communityId].join("/"),
    communityManageAccess: (communityId: string) =>
      [adminUrl, "communities", communityId, "manage-access"].join("/"),
    communityUpdate: (communityId: string) =>
      [adminUrl, "communities", communityId, "edit"].join("/"),
    communityProfessionalization: (communityId: string) =>
      [adminUrl, "communities", communityId, "professionalization"].join("/"),

    // Admin - Roles and Permissions
    rolesAndPermissions: () => `${adminUrl}/roles-and-permissions`,

    // Admin - Pools
    poolTable: () => [adminUrl, "pools"].join("/"),
    poolCreate: () => [adminUrl, "pools", "create"].join("/"),
    poolView: (poolId: string) => [adminUrl, "pools", poolId].join("/"),
    poolUpdate: (poolId: string) =>
      [adminUrl, "pools", poolId, "edit"].join("/"),
    assessmentPlanBuilder: (poolId: string) =>
      [adminUrl, "pools", poolId, "plan"].join("/"),
    poolPreview: (poolId: string) =>
      [adminUrl, "pools", poolId, "preview"].join("/"),
    poolManageAccess: (poolId: string) =>
      [adminUrl, "pools", poolId, "manage-access"].join("/"),
    poolActivity: (poolId: string) => `${adminUrl}/pools/${poolId}/activity`,

    // Admin - Pool Candidates
    poolCandidates: () => [adminUrl, "pool-candidates"].join("/"),
    poolCandidateTable: (poolId: string) =>
      [adminUrl, "pools", poolId, "pool-candidates"].join("/"),
    poolCandidateCreate: (poolId: string) =>
      [adminUrl, "pools", poolId, "pool-candidates", "create"].join("/"),
    poolCandidateUpdate: (poolId: string, poolCandidateId: string) =>
      [
        adminUrl,
        "pools",
        poolId,
        "pool-candidates",
        poolCandidateId,
        "edit",
      ].join("/"),
    poolCandidateApplication: (poolCandidateId: string) =>
      [adminUrl, "candidates", poolCandidateId, "application"].join("/"),

    // Admin - Users
    userTable: () => [adminUrl, "users"].join("/"),
    userCreate: () => [adminUrl, "users", "create"].join("/"),
    userView: (userId: string) => [adminUrl, "users", userId].join("/"),
    userEmployeeProfile: (userId: string) =>
      [adminUrl, "users", userId, "employee-profile"].join("/"),
    userCareerExperience: (userId: string) =>
      `${adminUrl}/users/${userId}/experience`,
    userSkills: (userId: string) => `${adminUrl}/users/${userId}/skills`,
    userRecruitment: (userId: string) =>
      `${adminUrl}/users/${userId}/recruitment`,
    userAdvancedTools: (userId: string) => `${adminUrl}/users/${userId}/tools`,
    userProfile: (userId: string) => [adminUrl, "users", userId].join("/"),
    userUpdate: (userId: string) =>
      [adminUrl, "users", userId, "edit"].join("/"),

    // Admin - Talent Requests
    talentRequests: () => `${adminUrl}/talent-requests`,
    talentRequestView: (id: string) => `${adminUrl}/talent-requests/${id}`,
    talentRequestTracking: (id: string) =>
      `${adminUrl}/talent-requests/${id}/tracking`,

    // Admin - Classifications
    classificationTable: () =>
      [adminUrl, "settings", "classifications"].join("/"),
    classificationCreate: () =>
      [adminUrl, "settings", "classifications", "create"].join("/"),
    classificationView: (id: string) =>
      `${adminUrl}/settings/classifications/${id}`,
    classificationUpdate: (classificationId: string) =>
      [adminUrl, "settings", "classifications", classificationId, "edit"].join(
        "/",
      ),

    // Admin - Skills
    skillTable: () => [adminUrl, "settings", "skills"].join("/"),
    skillCreate: () => [adminUrl, "settings", "skills", "create"].join("/"),
    skillView: (skillId: string) =>
      [adminUrl, "settings", "skills", skillId].join("/"),
    skillUpdate: (skillId: string) =>
      [adminUrl, "settings", "skills", skillId, "edit"].join("/"),

    // Admin - Skill Families
    skillFamilyTable: () => [adminUrl, "settings", "skill-families"].join("/"),
    skillFamilyView: (id: string) =>
      `${adminUrl}/settings/skill-families/${id}`,
    skillFamilyCreate: () =>
      [adminUrl, "settings", "skill-families", "create"].join("/"),
    skillFamilyUpdate: (skillFamilyId: string) =>
      [adminUrl, "settings", "skill-families", skillFamilyId, "edit"].join("/"),

    // Admin - Departments
    departmentTable: () => [adminUrl, "settings", "departments"].join("/"),
    departmentCreate: () =>
      [adminUrl, "settings", "departments", "create"].join("/"),
    departmentView: (departmentId: string) =>
      [adminUrl, "settings", "departments", departmentId].join("/"),
    departmentUpdate: (departmentId: string) =>
      [adminUrl, "settings", "departments", departmentId, "edit"].join("/"),
    departmentAdvancedTools: (departmentId: string) =>
      [
        adminUrl,
        "settings",
        "departments",
        departmentId,
        "advanced-tools",
      ].join("/"),
    departmentManageAccess: (departmentId: string) =>
      [adminUrl, "settings", "departments", departmentId, "manage-access"].join(
        "/",
      ),

    // Admin - Department (singular)
    departmentDashboard: () => [adminUrl, "department"].join("/"),

    // Admin - Development Programs
    developmentProgramTable: () =>
      [adminUrl, "settings", "development-programs"].join("/"),
    developmentProgramCreate: () =>
      [adminUrl, "settings", "development-programs", "create"].join("/"),
    developmentProgramView: (developmentProgramId: string) =>
      [adminUrl, "settings", "development-programs", developmentProgramId].join(
        "/",
      ),
    developmentProgramUpdate: (developmentProgramId: string) =>
      [
        adminUrl,
        "settings",
        "development-programs",
        developmentProgramId,
        "edit",
      ].join("/"),

    // Admin - Announcements
    announcements: () => [adminUrl, "settings", "announcements"].join("/"),

    // IAP
    iap: () => [baseUrl, "indigenous-it-apprentice"].join("/"),
    iapManager: () => [baseUrl, "indigenous-it-apprentice", "hire"].join("/"),

    // Jobs
    jobs: () => `${baseUrl}/jobs`, // tab group landing page
    openOpportunities: () => `${baseUrl}/jobs`,
    closedJobs: () => `${baseUrl}/jobs/closed`,
    jobPoster: (processId: string) => `${baseUrl}/jobs/${processId}`,
    jobPosterArchive: (processId: string) =>
      `${baseUrl}/jobs/closed/${processId}`,

    // Applications
    application: (applicationId: string) =>
      [baseUrl, "applications", applicationId].join("/"),

    // Application
    applicationWelcome: (applicationId: string) =>
      [baseUrl, "applications", applicationId, "welcome"].join("/"),
    applicationProfile: (applicationId: string) =>
      [baseUrl, "applications", applicationId, "profile"].join("/"),
    applicationCareerTimeline: (applicationId: string) =>
      [baseUrl, "applications", applicationId, "career-timeline"].join("/"),
    applicationCareerTimelineIntro: (applicationId: string) =>
      [
        baseUrl,
        "applications",
        applicationId,
        "career-timeline",
        "introduction",
      ].join("/"),
    applicationCareerTimelineAdd: (applicationId: string) =>
      [baseUrl, "applications", applicationId, "career-timeline", "add"].join(
        "/",
      ),
    applicationCareerTimelineEdit: (
      applicationId: string,
      experienceId: string,
    ) =>
      [
        baseUrl,
        "applications",
        applicationId,
        "career-timeline",
        experienceId,
      ].join("/"),
    applicationEducation: (applicationId: string) =>
      [baseUrl, "applications", applicationId, "education"].join("/"),
    applicationSkills: (applicationId: string) =>
      [baseUrl, "applications", applicationId, "skills"].join("/"),
    applicationSkillsIntro: (applicationId: string) =>
      [baseUrl, "applications", applicationId, "skills", "introduction"].join(
        "/",
      ),
    applicationQuestions: (applicationId: string) =>
      [baseUrl, "applications", applicationId, "questions"].join("/"),
    applicationQuestionsIntro: (applicationId: string) =>
      [
        baseUrl,
        "applications",
        applicationId,
        "questions",
        "introduction",
      ].join("/"),
    applicationReview: (applicationId: string) =>
      [baseUrl, "applications", applicationId, "review"].join("/"),
    applicationSuccess: (applicationId: string) =>
      [baseUrl, "applications", applicationId, "success"].join("/"),

    // Profile Routes
    profile: (section?: UserProfilePageSectionId) => {
      const fragment = section ? `#${section}` : "";
      return [applicantUrl, "personal-information"].join("/") + fragment;
    },
    verifyContactEmail: (opts?: { emailAddress?: string | null }) => {
      const searchParams = new Map<string, string>();
      if (opts?.emailAddress) {
        searchParams.set("emailAddress", opts.emailAddress);
      }
      return (
        [applicantUrl, "verify-contact-email"].join("/") +
        createSearchQuery(searchParams)
      );
    },
    verifyWorkEmail: () => [applicantUrl, "verify-work-email"].join("/"),

    // Career timeline
    careerTimeline: () => [applicantUrl, "career-timeline"].join("/"),
    editExperience: (
      experienceId: string,
      opts?: { applicationId?: string },
    ) => {
      const searchParams = new Map<string, string>();
      if (opts?.applicationId) {
        searchParams.set("applicationId", opts.applicationId);
      }
      return (
        [applicantUrl, "career-timeline", experienceId, "edit"].join("/") +
        createSearchQuery(searchParams)
      );
    },
    createExperience: () =>
      [applicantUrl, "career-timeline", "create"].join("/"),
    createExperienceType: (
      experienceType: ExperienceType,
      opts?: { applicationId?: string },
    ) => {
      const searchParams = new Map<string, string>();
      if (opts?.applicationId) {
        searchParams.set("applicationId", opts.applicationId);
      }
      return (
        [
          applicantUrl,
          "career-timeline",
          "create",
          experienceTypeSlugs[experienceType],
        ].join("/") + createSearchQuery(searchParams)
      );
    },

    // Community interests
    communityInterest: (communityInterestId: string) =>
      `${applicantUrl}/community-interests/${communityInterestId}`,

    // Profile and Applications
    profileAndApplications: () => applicantUrl,

    // Employee profile
    employeeVerification: () => `${baseUrl}/employee`,
    careerPlanning: () => `${baseUrl}/employee/career-planning`,
    employeeProfileFunctionalCommunities: () =>
      `${baseUrl}/employee/communities`,
    talentNominations: () => `${baseUrl}/employee/nominations`,

    skillPortfolio: () => [applicantUrl, "skills"].join("/"),
    skillShowcase: () => [showcase].join("/"),
    editUserSkill: (skillId: string) =>
      [applicantUrl, "skills", skillId].join("/"),
    topBehaviouralSkills: () =>
      [showcase, "top-5-behavioural-skills"].join("/"),
    topTechnicalSkills: () => [showcase, "top-10-technical-skills"].join("/"),
    improveBehaviouralSkills: () =>
      [showcase, "3-behavioural-skills-to-improve"].join("/"),
    improveTechnicalSkills: () =>
      [showcase, "5-technical-skills-to-train"].join("/"),

    // Notifications
    notifications: () => [applicantUrl, "notifications"].join("/"),
    unsubscribe: () => [baseUrl, "notifications", "unsubscribe"].join("/"),

    // Account Settings
    accountSettings: () => [applicantUrl, "settings"].join("/"),
    notificationSettings: () =>
      [applicantUrl, "settings", "notification-settings"].join("/"),

    // Community interests
    createCommunityInterest: (opts?: { from?: string }) => {
      const searchParams = new Map<string, string>();
      if (opts?.from) {
        searchParams.set("from", opts.from);
      }
      return (
        [applicantUrl, "community-interests", "create"].join("/") +
        createSearchQuery(searchParams)
      );
    },
    updateCommunityInterest: (id: string, opts?: { from?: string }) => {
      const searchParams = new Map<string, string>();
      if (opts?.from) {
        searchParams.set("from", opts.from);
      }
      return (
        [applicantUrl, "community-interests", id].join("/") +
        createSearchQuery(searchParams)
      );
    },

    // Job poster templates
    jobPosterTemplates: () => [baseUrl, "job-templates"].join("/"),
    jobPosterTemplate: (templateId: string) =>
      [baseUrl, "job-templates", templateId].join("/"),

    // Admin job poster templates
    jobPosterTemplateTable: () =>
      [adminUrl, "settings", "job-templates"].join("/"),
    jobPosterTemplateCreate: () =>
      [adminUrl, "settings", "job-templates", "create"].join("/"),
    jobPosterTemplateUpdate: (jobPosterTemplateId: string) =>
      [adminUrl, "settings", "job-templates", jobPosterTemplateId].join("/"),

    // Manager pages
    manager: () => managerUrl,

    // IT Training Fund
    itTrainingFund: () => [baseUrl, "it-training-fund"].join("/"),
    instructorLedTraining: () =>
      [baseUrl, "it-training-fund", "instructor-led-training"].join("/"),
    instructorLedTrainingOpportunity: (id: string) =>
      [baseUrl, "it-training-fund", "instructor-led-training", id].join("/"),
    certificationExamVouchers: () =>
      [baseUrl, "it-training-fund", "certification-exam-vouchers"].join("/"),

    // Training Opportunities (Admin)
    trainingOpportunitiesIndex: () =>
      [adminUrl, "training-opportunities"].join("/"),
    trainingOpportunityCreate: () =>
      [adminUrl, "training-opportunities", "create"].join("/"),
    trainingOpportunityView: (trainingOpportunityId: string) =>
      [adminUrl, "training-opportunities", trainingOpportunityId].join("/"),
    trainingOpportunityUpdate: (trainingOpportunityId: string) =>
      [adminUrl, "training-opportunities", trainingOpportunityId, "edit"].join(
        "/",
      ),

    // Admin - Work Streams
    workStreamTable: () => [adminUrl, "settings", "work-streams"].join("/"),
    workStreamCreate: () =>
      [adminUrl, "settings", "work-streams", "create"].join("/"),
    workStreamView: (id: string) => `${adminUrl}/settings/work-streams/${id}`,
    workStreamUpdate: (workStreamId: string) =>
      [adminUrl, "settings", "work-streams", workStreamId, "edit"].join("/"),

    // Admin - Community Talent
    communityTalentPage: () => [adminUrl, "community-talent"].join("/"),

    // Talent management
    talentManagementEvents: () => [communitiesUrl, "talent-events"].join("/"),
    adminTalentManagementEvents: () => `${adminUrl}/talent-events`,
    createTalentManagementEvent: () => `${adminUrl}/talent-events/create`,
    updateTalentManagementEvent: (eventId: string) =>
      `${adminUrl}/talent-events/${eventId}/edit`,
    adminTalentManagementEvent: (eventId: string) =>
      `${adminUrl}/talent-events/${eventId}`,
    adminTalentManagementEventNominations: (eventId: string) =>
      `${adminUrl}/talent-events/${eventId}/nominations`,
    createTalentNomination: (nominationEventId: string) =>
      `${communitiesUrl}/talent-events/${nominationEventId}/create-talent-nomination`,
    talentNomination: (nominationId: string) =>
      `${communitiesUrl}/talent-nominations/${nominationId}`,
    talentNominationGroup: (eventId: string, nominationGroupId: string) =>
      `${adminUrl}/talent-events/${eventId}/nominations/${nominationGroupId}`,
    talentNominationGroupProfile: (
      eventId: string,
      nominationGroupId: string,
    ) =>
      `${adminUrl}/talent-events/${eventId}/nominations/${nominationGroupId}/profile`,
    talentNominationGroupExperience: (
      eventId: string,
      nominationGroupId: string,
    ) =>
      `${adminUrl}/talent-events/${eventId}/nominations/${nominationGroupId}/career-experience`,
    talentNominationGroupHistory: (
      eventId: string,
      nominationGroupId: string,
    ) =>
      `${adminUrl}/talent-events/${eventId}/nominations/${nominationGroupId}/history`,

    // Comptrollership
    comptrollershipExecutivesPage: () =>
      [baseUrl, "comptrollership-executives"].join("/"),

    // TC Report mini-site
    tcReport: () => `/static/tc-report/${lang}/talent-cloud/report`,
  };
};

const useRoutes = () => {
  const intl = useIntl();
  const locale = getLocale(intl);

  return getRoutes(locale);
};

export default useRoutes;
