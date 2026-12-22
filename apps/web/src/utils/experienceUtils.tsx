import BookOpenIcon from "@heroicons/react/20/solid/BookOpenIcon";
import BriefcaseIcon from "@heroicons/react/20/solid/BriefcaseIcon";
import LightBulbIcon from "@heroicons/react/20/solid/LightBulbIcon";
import StarIcon from "@heroicons/react/20/solid/StarIcon";
import UserGroupIcon from "@heroicons/react/20/solid/UserGroupIcon";
import InformationCircleIcon from "@heroicons/react/24/solid/InformationCircleIcon";
import { differenceInMonths } from "date-fns/differenceInMonths";
import { isPast } from "date-fns/isPast";
import { parseISO } from "date-fns/parseISO";
import type { ReactNode } from "react";
import type { IntlShape } from "react-intl";
import { useIntl } from "react-intl";

import { strToFormDate } from "@gc-digital-talent/date-helpers";
import type {
  AwardedScope,
  AwardedTo,
  CafEmploymentType,
  CafForce,
  CafRank,
  CSuiteRoleTitle,
  ExternalRoleSeniority,
  ExternalSizeOfOrganization,
  GovContractorRoleSeniority,
  GovContractorType,
  LocalizedString,
  SkillCategory,
} from "@gc-digital-talent/graphql";
import {
  DegreeType,
  EducationStatus,
  EducationType,
  EmploymentCategory,
  FellowshipType,
  GovEmployeeType,
  GovPositionType,
} from "@gc-digital-talent/graphql";
import {
  nodeToString,
  uniqueItems,
  unpackMaybes,
  empty,
} from "@gc-digital-talent/helpers";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";
import type {
  GenericLocalizedEnum,
  LocalizedEnumValue,
} from "@gc-digital-talent/i18n";
import { defaultLogger } from "@gc-digital-talent/logger";
import type { IconType } from "@gc-digital-talent/ui";

import type {
  AllExperienceFormValues,
  ExperienceDetailsDefaultValues,
  ExperienceDetailsSubmissionData,
  ExperienceForDate,
  ExperienceFormValues,
  ExperienceType,
  FormSkills,
} from "~/types/experience";

import useRoutes from "../hooks/useRoutes";
import experienceMessages from "../messages/experienceMessages";
import { formattedDate, getDateRange } from "./dateUtils";

/**
 * Gets all of the experience form labels
 * based on the type of experience the user
 * is creating/editing
 *
 * @param intl IntlShape
 * @param experienceType  ExperienceType
 * @returns Record<string, ReactNode>
 */
export const getExperienceFormLabels = (
  intl: IntlShape,
  experienceType?: ExperienceType,
) => {
  let organization = intl.formatMessage({
    defaultMessage: "Organization",
    id: "Phlp8j",
    description: "Label displayed for organization input",
  });

  if (experienceType === "community") {
    organization = intl.formatMessage({
      defaultMessage: "Group, organization, or community",
      id: "c11b35",
      description:
        "Label displayed on Community Experience form for organization input",
    });
  }

  const keyTasksAndResponsibilities = intl.formatMessage({
    defaultMessage: "Key tasks and responsibilities",
    id: "0J8XAX",
    description:
      "Label displayed on Experience form for key tasks and responsibilities field.",
  });

  let details = intl.formatMessage({
    defaultMessage: "Additional details",
    id: "fPIZn9",
    description:
      "Label displayed on experience form/card for additional details input/section",
  });

  if (experienceType === "work" || experienceType === "community") {
    details = keyTasksAndResponsibilities;
  }

  return {
    type: intl.formatMessage({
      defaultMessage: "Experience type",
      id: "chnoRd",
      description: "Label for the type of experience a user is creating",
    }),
    typeNullSelection: intl.formatMessage({
      defaultMessage: "Select a type",
      id: "5PUycY",
      description: "Default selection for the experience type field",
    }),
    selectType: intl.formatMessage({
      defaultMessage: "Select a type of experience",
      id: "jw6Umr",
      description:
        "Heading for the experience type section fo the experience form",
    }),
    awardTitle: intl.formatMessage({
      defaultMessage: "Title of the award",
      id: "aDzHrq",
      description: "Label displayed on award form for award title input",
    }),
    awardedDate: intl.formatMessage({
      defaultMessage: "Date awarded",
      id: "RDkTqP",
      description: "Label displayed on award form for date awarded input",
    }),
    awardedTo: intl.formatMessage({
      defaultMessage: "Recipient",
      id: "850QUT",
      description: "Label displayed on Award form for awarded to input",
    }),
    issuedBy: intl.formatMessage({
      defaultMessage: "Issuing organization or institution",
      id: "bW9d6v",
      description: "Label displayed on award form for organization section",
    }),
    awardedScope: intl.formatMessage({
      defaultMessage: "Scope of the award",
      id: "cvI3z6",
      description: "Label displayed on Award form for award scope input",
    }),
    relatedExperience: intl.formatMessage({
      defaultMessage: "Related experience",
      id: "G/VuSY",
      description: "Label displayed on Award form for related experience input",
    }),
    projectName: intl.formatMessage({
      defaultMessage: "Name of the project",
      id: "1NdwmN",
      description:
        "Label displayed on Award form for awarded to project name input",
    }),
    employmentCategory: intl.formatMessage({
      defaultMessage: "Employment category",
      id: "BdpXAF",
      description: "Label for the employment category radio group",
    }),
    department: intl.formatMessage({
      defaultMessage: "Department",
      id: "9aW0M6",
      description: "Title for department",
    }),
    role: intl.formatMessage({
      defaultMessage: "My role",
      id: "nyQyqM",
      description: "Label displayed on an Experience form for role input",
    }),
    jobTitle: intl.formatMessage({
      defaultMessage: "Job title",
      id: "0DjWBj",
      description:
        "Label displayed on Work Experience form for job title input",
    }),
    organization,
    project: intl.formatMessage({
      defaultMessage: "Project or product",
      id: "5+J43O",
      description:
        "Label displayed on Community Experience form for project input",
    }),
    startDate: intl.formatMessage({
      defaultMessage: "Start date",
      id: "Yaxm1W",
      description: "Label displayed on an Experience form for start date input",
    }),
    issueDate: intl.formatMessage({
      defaultMessage: "Issue date",
      id: "TTE5K9",
      description: "Label displayed on an Experience form for issue date input",
    }),
    prospectiveIssueDate: intl.formatMessage({
      defaultMessage: "Prospective issue date",
      id: "yKcyL9",
      description:
        "Label displayed on an Experience form for prospective issue date input",
    }),
    endDate: intl.formatMessage({
      defaultMessage: "End date",
      id: "cD3QKi",
      description: "Label displayed on an Experience form for end date input",
    }),
    expectedEndDate: intl.formatMessage({
      defaultMessage: "Prospective end date",
      id: "GUMYhp",
      description:
        "Label displayed on an Experience form for prospective end date input",
    }),
    expiryDate: intl.formatMessage(commonMessages.expiryDate),
    prospectiveExpiryDate: intl.formatMessage({
      defaultMessage: "Prospective expiry date",
      id: "2UKk4c",
      description:
        "Label displayed on an Experience form for prospective expiry date input",
    }),
    dateRange: intl.formatMessage({
      defaultMessage: "Start/end date",
      id: "PVzyQl",
      description: "Label for the start/end date for an experience",
    }),
    educationType: intl.formatMessage({
      defaultMessage: "Type of education or certificate",
      id: "NVEnZS",
      description: "Label displayed on Education form for education type input",
    }),
    degreeType: intl.formatMessage({
      defaultMessage: "Type of degree or diploma",
      id: "XYtPRu",
      description:
        "Label displayed on Education form for degree/diploma/certificate type input",
    }),
    areaOfStudy: intl.formatMessage({
      defaultMessage: "Area of study",
      id: "nzw1ry",
      description: "Label displayed on education form for area of study input",
    }),
    institution: intl.formatMessage({
      defaultMessage: "Institution or school",
      id: "0CeQ12",
      description: "Label displayed on education form for institution input",
    }),
    educationStatus: intl.formatMessage({
      defaultMessage: "Completion status",
      id: "M/KgP9",
      description: "Label displayed on education form for status input",
    }),
    thesisTitle: intl.formatMessage({
      defaultMessage: "Thesis or dissertation",
      id: "mXwAfu",
      description: "Label displayed on education form for thesis title input",
    }),
    licenseOrAccreditation: intl.formatMessage({
      defaultMessage: "License or accreditation",
      id: "Z8yKiP",
      description:
        "Label displayed on education form for license or accreditation input",
    }),
    certification: intl.formatMessage({
      defaultMessage: "Certification",
      id: "uAe0kc",
      description: "Label displayed on education form for certification input",
    }),
    courseName: intl.formatMessage({
      defaultMessage: "Course name",
      id: "iJXHYu",
      description: "Label displayed on education form for course name input",
    }),
    fellowshipType: intl.formatMessage({
      defaultMessage: "Type of fellowship",
      id: "SevzT7",
      description:
        "Label displayed on education form for fellowship type input",
    }),
    otherFellowshipType: intl.formatMessage({
      defaultMessage: "Other type of fellowship",
      id: "hr2X3H",
      description:
        "Label displayed on education form for other fellowship type input",
    }),
    otherEducationType: intl.formatMessage({
      defaultMessage: "Other type of education",
      id: "EXf+z4",
      description:
        "Label displayed on education form for other education type input",
    }),
    experienceTitle: intl.formatMessage({
      defaultMessage: "Short title for this experience",
      id: "97UAb8",
      description:
        "Label displayed on Personal Experience form for experience title input",
    }),
    experienceDescription: intl.formatMessage({
      defaultMessage: "Experience description",
      id: "rMJ7fd",
      description:
        "Label displayed on Personal Experience form for experience description input",
    }),
    learningDescription: intl.formatMessage({
      defaultMessage: "Learning description",
      id: "FEffiH",
      description:
        "Label displayed on Personal Experience form for learning description input",
    }),
    organizationOrPlatform: intl.formatMessage({
      defaultMessage: "Organization, platform, or theme",
      id: "2I1HYQ",
      description:
        "Label displayed on Personal Experience form for organization or overarching theme input",
    }),
    disclaimer: intl.formatMessage({
      defaultMessage: "Disclaimer",
      id: "sapxcU",
      description:
        "Label displayed on Personal Experience form for disclaimer bounded box",
    }),
    team: intl.formatMessage({
      defaultMessage: "Team or division",
      id: "LcgdMY",
      description:
        "Label displayed on Work Experience form for team/division input",
    }),
    details,
    howIUsed: intl.formatMessage({
      defaultMessage: "How I used",
      id: "jH5egG",
      description:
        "Label displayed on experience form/card for how a skill was applied section",
    }),
    classificationGroup: intl.formatMessage(commonMessages.group),
    classificationLevel: intl.formatMessage(commonMessages.level),
    extSizeOfOrganization: intl.formatMessage({
      defaultMessage: "Size of the organization",
      id: "HP5PEg",
      description: "Label for the size of the organization radio group",
    }),
    extRoleSeniority: intl.formatMessage({
      defaultMessage: "Seniority of the role",
      id: "34NvoS",
      description: "Label for the seniority of the role radio group",
    }),
    govEmploymentType: intl.formatMessage({
      defaultMessage: "Employment type",
      id: "uaEMMO",
      description: "Label for the employment type radio group",
    }),
    classification: intl.formatMessage({
      defaultMessage: "Classification",
      id: "d1FYv4",
      description: "Label displayed on Work Experience card for classification",
    }),
    govPositionType: intl.formatMessage({
      defaultMessage: "Position type",
      id: "0Dp1N4",
      description: "Label for the position type radio group",
    }),
    govContractorRoleSeniority: intl.formatMessage({
      defaultMessage: "Seniority of the role",
      id: "34NvoS",
      description: "Label for the seniority of the role radio group",
    }),
    govContractorType: intl.formatMessage({
      defaultMessage: "Contractor type",
      id: "Ym2fFN",
      description: "Label for the role seniority radio group",
    }),
    contractorFirmAgencyName: intl.formatMessage({
      defaultMessage: "Contracting firm or agency",
      id: "Mea0Vt",
      description: "Label for the contracting firm or agency text field",
    }),
    cafEmploymentType: intl.formatMessage({
      defaultMessage: "Employment type",
      id: "uaEMMO",
      description: "Label for the employment type radio group",
    }),
    cafRank: intl.formatMessage({
      defaultMessage: "Rank category",
      id: "4fV+wX",
      description: "Label for the rank category radio group",
    }),
    cafForce: intl.formatMessage({
      defaultMessage: "Military force",
      id: "kdXBAS",
      description: "Label for the military force radio group",
    }),
    supervisoryPosition: intl.formatMessage({
      defaultMessage: "Management or supervisory status",
      id: "PSIaKn",
      description: "Label for supervisory position field",
    }),
    supervisedEmployees: intl.formatMessage({
      defaultMessage: "Employee supervision",
      id: "T5nYy9",
      description: "Label for employee supervision field",
    }),
    supervisedEmployeesNumber: intl.formatMessage({
      defaultMessage: "Number of employees",
      id: "0vNb2/",
      description: "Label for number of employees field",
    }),
    budgetManagement: intl.formatMessage({
      defaultMessage: "Budget management or delegated signing authority",
      id: "uVtmGg",
      description: "Label for budget management field",
    }),
    annualBudgetAllocation: intl.formatMessage({
      defaultMessage: "Annual budget allocation (CAD$)",
      id: "ZEmZm4",
      description: "Label for annual budget allocation field",
    }),
    seniorManagementStatus: intl.formatMessage({
      defaultMessage: "Senior management status",
      id: "UAscG1",
      description: "Label for senior management status field",
    }),
    cSuiteRoleTitle: intl.formatMessage({
      defaultMessage: "C-suite role title",
      id: "KgG9BM",
      description: "Label for c-suite role title field",
    }),
    otherCSuiteRoleTitle: intl.formatMessage({
      defaultMessage: "Other C-suite title",
      id: "ZLKng1",
      description: "Label for other c-suite role title field",
    }),
    roleStatus: intl.formatMessage({
      defaultMessage: "Status of this role",
      id: "T29e79",
      description: "Label for status of this role experience field",
    }),
    activeRole: intl.formatMessage({
      defaultMessage: "I'm currently active in this role.",
      id: "nF3JZd",
      description:
        "Label displayed on Experience form for currently active option",
    }),
    pastRole: intl.formatMessage({
      defaultMessage: "This is a role I held in the past.",
      id: "ZijW8r",
      description: "Label displayed on Experience form for past role option.",
    }),
    keyTasksAndResponsibilities,
    keyTasksDescription: intl.formatMessage({
      defaultMessage:
        "The following section should be a high-level overview focusing on what you did in the role. Try to keep this field clear and concise as you'll be able to provide more detailed information when linking skills to this experience.",
      id: "NEycpM",
      description:
        "Help text for the experience key tasks and responsibilities field",
    }),
    projectOrRole: intl.formatMessage({
      defaultMessage: "The project or role",
      id: "II8QD3",
      description: "Label for the personal experience title",
    }),
  };
};

/**
 * Massages the form values to a shape
 * that can we can POST to the API in
 * a mutation.
 *
 * A simpler copy exists for just creating a work experience in apps/web/src/pages/Auth/RegistrationPages/EmployeeInformationPage/EmployeeInformationPage.tsx with no skills.
 *
 * @param type  ExperienceType
 * @param data  ExperienceFormValues<AllExperienceFormValues>
 * @returns ExperienceDetailsSubmissionData
 */
export const formValuesToSubmitData = (
  data: ExperienceFormValues<AllExperienceFormValues>,
  type?: ExperienceType | "",
): ExperienceDetailsSubmissionData => {
  const {
    issuedBy,
    awardTitle,
    awardedDate,
    awardedTo,
    awardedScope,
    role,
    organization,
    project,
    team,
    startDate,
    endDate,
    educationStatus,
    educationType,
    areaOfStudy,
    institution,
    thesisTitle,
    otherEducationType,
    degreeType,
    licenseOrAccreditation,
    certification,
    courseName,
    fellowshipType,
    otherFellowshipType,
    issueDate,
    prospectiveIssueDate,
    expectedEndDate,
    expiryDate,
    prospectiveExpiryDate,
    experienceTitle,
    learningDescription,
    employmentCategory,
    extSizeOfOrganization,
    extRoleSeniority,
    department: departmentId,
    govEmploymentType,
    govPositionType,
    govContractorRoleSeniority,
    govContractorType,
    contractorFirmAgencyName,
    classificationLevel: classificationId,
    cafEmploymentType,
    cafForce,
    cafRank,
    workStreams,
    supervisoryPosition,
    supervisedEmployees,
    supervisedEmployeesNumber,
    budgetManagement,
    annualBudgetAllocation,
    seniorManagementStatus,
    cSuiteRoleTitle,
    otherCSuiteRoleTitle,
    projectName,
    relatedExperienceId,
    relatedExperienceType,
  } = data;

  // for government employee experiences only, expected end date is present in end date field
  // SUBSTANTIVE the exception, accessible solely through INDETERMINATE
  const allowExpectedEndDate =
    employmentCategory === EmploymentCategory.GovernmentOfCanada &&
    govPositionType !== GovPositionType.Substantive;

  // Determine dates for education experiences
  const licenseOrCertification =
    educationType === EducationType.LicenseAccreditation ||
    educationType === EducationType.ProfessionalCertification;
  let educationStartDate: string | undefined | null;
  let educationEndDate: string | undefined | null;
  let educationProspectiveEndDate: string | undefined | null;
  if (educationStatus === EducationStatus.InProgress) {
    if (licenseOrCertification) {
      educationStartDate = prospectiveIssueDate;
      educationEndDate = null;
      educationProspectiveEndDate = prospectiveExpiryDate;
    } else {
      educationStartDate = startDate;
      educationEndDate = null;
      educationProspectiveEndDate = expectedEndDate;
    }
  } else {
    if (licenseOrCertification) {
      if (educationStatus === EducationStatus.DidNotComplete) {
        educationStartDate = null;
        educationEndDate = null;
        educationProspectiveEndDate = null;
      } else {
        educationStartDate = issueDate;
        educationEndDate = expiryDate;
        educationProspectiveEndDate = null;
      }
    } else {
      educationStartDate = startDate;
      educationEndDate = endDate;
      educationProspectiveEndDate = null;
    }
  }

  const dataMap: Record<ExperienceType, ExperienceDetailsSubmissionData> = {
    award: {
      title: awardTitle,
      issuedBy,
      awardedDate,
      awardedTo,
      awardedScope,
      projectName,
      relatedExperienceId: relatedExperienceId ?? null,
      relatedExperienceType: relatedExperienceType
        ? `App\\Models\\${relatedExperienceType}`
        : null,
    },
    community: {
      title: role,
      organization,
      project,
      startDate,
      endDate: endDate ?? null,
    },
    education: {
      educationType,
      status: educationStatus,
      areaOfStudy,
      institution,
      thesisTitle,
      startDate: educationStartDate,
      endDate: educationEndDate,
      otherEducationType,
      degreeType,
      licenseOrAccreditation,
      certification,
      courseName,
      fellowshipType,
      otherFellowshipType,
      prospectiveEndDate: educationProspectiveEndDate,
    },
    personal: {
      title: experienceTitle,
      organization,
      learningDescription: learningDescription,
      startDate,
      endDate: endDate ?? null,
    },
    work: {
      role,
      organization,
      division: team,
      startDate,
      endDate: allowExpectedEndDate || endDate ? endDate : null,
      employmentCategory,
      extSizeOfOrganization,
      extRoleSeniority,
      department: departmentId ? { connect: departmentId } : null,
      govEmploymentType,
      govPositionType,
      govContractorRoleSeniority,
      govContractorType,
      contractorFirmAgencyName,
      classificationId: classificationId ?? null,
      cafEmploymentType,
      cafForce,
      cafRank,
      workStreams: {
        sync: workStreams,
      },
      supervisoryPosition,
      supervisedEmployees,
      supervisedEmployeesNumber: Number(supervisedEmployeesNumber),
      budgetManagement,
      annualBudgetAllocation: Number(annualBudgetAllocation),
      seniorManagementStatus,
      cSuiteRoleTitle,
      otherCSuiteRoleTitle,
    },
  };

  let skillSync;
  if (data.skills) {
    skillSync = data.skills
      ? [
          ...(data.skills
            ? data.skills.map((skill) => {
                return {
                  id: skill.skillId,
                  details: skill.details ?? "",
                };
              })
            : []),
        ]
      : undefined;
  }

  return {
    details: data.details,
    skills: { sync: skillSync },
    ...(type ? dataMap[type] : {}),
  };
};

export interface SimpleAnyExperience {
  __typename?:
    | "AwardExperience"
    | "CommunityExperience"
    | "EducationExperience"
    | "PersonalExperience"
    | "WorkExperience";
}

interface AwardExperienceTypename {
  __typename: "AwardExperience";
}

interface CommunityExperienceTypename {
  __typename: "CommunityExperience";
}

interface EducationExperienceTypename {
  __typename: "EducationExperience";
}

interface PersonalExperienceTypename {
  __typename: "PersonalExperience";
}

interface WorkExperienceTypename {
  __typename: "WorkExperience";
}

interface ExperienceEmploymentCategory extends SimpleAnyExperience {
  employmentCategory?: LocalizedEnumValue<EmploymentCategory> | null;
}

export const isAwardExperience = <T extends SimpleAnyExperience>(
  e: T,
): e is T & AwardExperienceTypename => e.__typename === "AwardExperience";
export const isCommunityExperience = <T extends SimpleAnyExperience>(
  e: T,
): e is T & CommunityExperienceTypename =>
  e.__typename === "CommunityExperience";
export const isEducationExperience = <T extends SimpleAnyExperience>(
  e: T,
): e is T & EducationExperienceTypename =>
  e.__typename === "EducationExperience";
export const isPersonalExperience = <T extends SimpleAnyExperience>(
  e: T,
): e is T & PersonalExperienceTypename => e.__typename === "PersonalExperience";
export const isWorkExperience = <T extends SimpleAnyExperience>(
  e: T,
): e is T & WorkExperienceTypename => e.__typename === "WorkExperience";
export const isGovWorkExperience = <T extends ExperienceEmploymentCategory>(
  e: T,
): e is T & WorkExperienceTypename =>
  isWorkExperience(e) &&
  e.employmentCategory?.value === EmploymentCategory.GovernmentOfCanada;

export const compareByDate = (e1: ExperienceForDate, e2: ExperienceForDate) => {
  // fit AwardExperience to startDate - endDate format
  const e1Adjusted = e1;
  const e2Adjusted = e2;
  if (e1.__typename === "AwardExperience") {
    e1Adjusted.startDate = e1.awardedDate;
    e1Adjusted.endDate = e1.awardedDate;
  }
  if (e2.__typename === "AwardExperience") {
    e2Adjusted.startDate = e2.awardedDate;
    e2Adjusted.endDate = e2.awardedDate;
  }

  const e1EndDate = e1Adjusted.endDate
    ? new Date(e1Adjusted.endDate).getTime()
    : null;
  const e2EndDate = e2Adjusted.endDate
    ? new Date(e2Adjusted.endDate).getTime()
    : null;
  const e1StartDate = e1Adjusted.startDate
    ? new Date(e1Adjusted.startDate).getTime()
    : -1;
  const e2StartDate = e2Adjusted.startDate
    ? new Date(e2Adjusted.startDate).getTime()
    : -1;

  // All items with no end date should be at the top and sorted by most recent start date.
  if (!e1EndDate && !e2EndDate) {
    return e2StartDate - e1StartDate;
  }

  if (!e1EndDate) {
    return -1;
  }

  if (!e2EndDate) {
    return 1;
  }

  // Items with end date should be sorted by most recent end date at top.
  return e2EndDate - e1EndDate;
};

/**
 * Convert the API experience type to
 * something more useable
 *
 * @param experience
 * @returns
 */
export const deriveExperienceType = (
  experience: SimpleAnyExperience,
): ExperienceType | undefined => {
  const map = new Map<SimpleAnyExperience["__typename"], ExperienceType>([
    ["AwardExperience", "award"],
    ["EducationExperience", "education"],
    ["CommunityExperience", "community"],
    ["PersonalExperience", "personal"],
    ["WorkExperience", "work"],
  ]);

  if (!experience.__typename) {
    return undefined;
  }

  return map.get(experience.__typename);
};

/**
 * Massage AwardExperience API data to form values
 *
 * @param experience
 * @returns
 */
interface IdReference {
  id: string;
}

interface RelatedExperience extends SimpleAnyExperience, IdReference {}

interface AwardExperienceFields {
  title?: string | null;
  issuedBy?: string | null;
  awardedDate?: string | null;
  awardedTo?: LocalizedEnumValue<AwardedTo> | null;
  awardedScope?: LocalizedEnumValue<AwardedScope> | null;
  projectName?: string | null;
  relatedExperience?: RelatedExperience | null;
  details?: string | null;
}

const getAwardExperienceDefaultValues = (experience: AwardExperienceFields) => {
  const {
    title,
    issuedBy,
    awardedDate,
    awardedTo,
    awardedScope,
    projectName,
    relatedExperience,
    details,
  } = experience;
  return {
    awardTitle: title,
    issuedBy,
    awardedDate,
    awardedTo: awardedTo?.value,
    awardedScope: awardedScope?.value,
    projectName,
    relatedExperienceId: relatedExperience?.id,
    relatedExperienceType: relatedExperience?.__typename,
    details,
  };
};

/**
 * Massage CommunityExperience API data to form values
 *
 * @param experience
 * @returns
 */
interface CommunityDefaultValueFields {
  title?: string | null;
  organization?: string | null;
  project?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  details?: string | null;
}

const getCommunityExperienceDefaultValues = (
  experience: CommunityDefaultValueFields,
) => {
  const { title, organization, project, startDate, endDate, details } =
    experience;
  return {
    role: title,
    organization,
    project,
    startDate,
    roleStatus: endDate ? "past" : "active",
    endDate,
    details,
  };
};

/**
 * Massage EducationExperience API data to form values
 *
 * @param experience
 * @returns
 */
interface EducationExperienceFields {
  educationType?: LocalizedEnumValue<EducationType> | null;
  status?: LocalizedEnumValue<EducationStatus> | null;
  areaOfStudy?: string | null;
  institution?: string | null;
  thesisTitle?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  details?: string | null;
  otherEducationType?: string | null;
  degreeType?: LocalizedEnumValue<DegreeType> | null;
  licenseOrAccreditation?: string | null;
  certification?: string | null;
  courseName?: string | null;
  fellowshipType?: LocalizedEnumValue<FellowshipType> | null;
  otherFellowshipType?: string | null;
  prospectiveEndDate?: string | null;
}

const getEducationStatusDefaultValue = (
  status: EducationExperienceFields["status"],
  educationType: EducationExperienceFields["educationType"],
) => {
  if (status?.value === EducationStatus.Audited) return null;

  const licenseOrCertification =
    educationType?.value === EducationType.LicenseAccreditation ||
    educationType?.value === EducationType.ProfessionalCertification;

  if (
    licenseOrCertification &&
    (status?.value === EducationStatus.SuccessCredential ||
      status?.value === EducationStatus.SuccessNoCredential)
  ) {
    return EducationStatus.Success;
  }

  return status?.value;
};

const getEducationExperienceDefaultValues = (
  experience: EducationExperienceFields,
) => {
  const {
    educationType,
    status,
    areaOfStudy,
    institution,
    thesisTitle,
    startDate,
    endDate,
    details,
    otherEducationType,
    degreeType,
    licenseOrAccreditation,
    certification,
    courseName,
    fellowshipType,
    otherFellowshipType,
    prospectiveEndDate,
  } = experience;
  return {
    educationType: educationType?.value,
    educationStatus: getEducationStatusDefaultValue(status, educationType),
    areaOfStudy:
      degreeType?.value === DegreeType.HighSchool ||
      educationType?.value === EducationType.LicenseAccreditation ||
      educationType?.value === EducationType.ProfessionalCertification
        ? null
        : areaOfStudy,
    institution,
    thesisTitle:
      educationType?.value !== EducationType.DegreeDiplomaCertificate ||
      degreeType?.value === DegreeType.HighSchool ||
      degreeType?.value === DegreeType.CollegeDiploma ||
      degreeType?.value === DegreeType.BachelorsDegree
        ? null
        : thesisTitle,
    startDate: startDate,
    issueDate: startDate,
    prospectiveIssueDate: startDate,
    endDate: endDate,
    expiryDate: endDate,
    expectedEndDate: prospectiveEndDate,
    prospectiveExpiryDate: prospectiveEndDate,
    details,
    otherEducationType,
    degreeType: degreeType?.value,
    licenseOrAccreditation,
    certification,
    courseName,
    fellowshipType: fellowshipType?.value,
    otherFellowshipType,
  };
};

/**
 * Massage PersonalExperience API data to form values
 *
 * @param experience
 * @returns
 */
interface PersonalExperienceFields {
  title?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  learningDescription?: string | null;
  organization?: string | null;
}

const getPersonalExperienceDefaultValues = (
  experience: PersonalExperienceFields,
) => {
  const { title, startDate, endDate, learningDescription, organization } =
    experience;
  return {
    experienceTitle: title,
    startDate,
    endDate,
    disclaimer: true,
    learningDescription,
    organization,
    roleStatus: endDate ? "past" : "active",
  };
};

/**
 * Massage WorkExperience API data to form values
 *
 * @param experience
 * @returns
 */
interface WorkClassification extends IdReference {
  group: string;
}

interface WorkExperienceFields {
  role?: string | null;
  organization?: string | null;
  division?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  employmentCategory?: LocalizedEnumValue<EmploymentCategory> | null;
  extSizeOfOrganization?: LocalizedEnumValue<ExternalSizeOfOrganization> | null;
  extRoleSeniority?: LocalizedEnumValue<ExternalRoleSeniority> | null;
  department?: IdReference | null;
  classification?: WorkClassification | null;
  govEmploymentType?: LocalizedEnumValue<GovEmployeeType> | null;
  govPositionType?: LocalizedEnumValue<GovPositionType> | null;
  govContractorRoleSeniority?: LocalizedEnumValue<GovContractorRoleSeniority> | null;
  govContractorType?: LocalizedEnumValue<GovContractorType> | null;
  contractorFirmAgencyName?: string | null;
  cafEmploymentType?: LocalizedEnumValue<CafEmploymentType> | null;
  cafForce?: LocalizedEnumValue<CafForce> | null;
  cafRank?: LocalizedEnumValue<CafRank> | null;
  workStreams?: IdReference[] | null;
  supervisoryPosition?: boolean | null;
  supervisedEmployees?: boolean | null;
  supervisedEmployeesNumber?: number | null;
  budgetManagement?: boolean | null;
  annualBudgetAllocation?: number | null;
  seniorManagementStatus?: boolean | null;
  cSuiteRoleTitle?: LocalizedEnumValue<CSuiteRoleTitle> | null;
  otherCSuiteRoleTitle?: string | null;
  details?: string | null;
}

const getWorkExperienceDefaultValues = (experience: WorkExperienceFields) => {
  const {
    role,
    organization,
    division,
    startDate,
    endDate,
    employmentCategory,
    extSizeOfOrganization,
    extRoleSeniority,
    department,
    classification,
    govEmploymentType,
    govPositionType,
    govContractorRoleSeniority,
    govContractorType,
    contractorFirmAgencyName,
    cafEmploymentType,
    cafForce,
    cafRank,
    workStreams,
    supervisoryPosition,
    supervisedEmployees,
    supervisedEmployeesNumber,
    budgetManagement,
    annualBudgetAllocation,
    seniorManagementStatus,
    cSuiteRoleTitle,
    otherCSuiteRoleTitle,
    details,
  } = experience;

  const isIndeterminate =
    govEmploymentType?.value === GovEmployeeType.Indeterminate;
  const indeterminateActing =
    isIndeterminate && govPositionType?.value === GovPositionType.Acting;
  const indeterminateAssignment =
    isIndeterminate && govPositionType?.value === GovPositionType.Assignment;
  const indeterminateSecondment =
    isIndeterminate && govPositionType?.value === GovPositionType.Secondment;

  const expectedEndDate =
    govEmploymentType?.value === GovEmployeeType.Student ||
    govEmploymentType?.value === GovEmployeeType.Casual ||
    govEmploymentType?.value === GovEmployeeType.Term ||
    indeterminateActing ||
    indeterminateAssignment ||
    indeterminateSecondment;

  let currentRole = false;

  if (endDate) {
    currentRole = false;
    if (expectedEndDate) {
      currentRole = endDate >= strToFormDate(new Date().toISOString());
    }
  } else {
    currentRole = true;
  }

  return {
    role,
    organization,
    team: division,
    startDate,
    roleStatus: currentRole ? "active" : "past",
    endDate,
    employmentCategory: employmentCategory?.value,
    extSizeOfOrganization: extSizeOfOrganization?.value,
    extRoleSeniority: extRoleSeniority?.value,
    department: department?.id,
    classificationGroup: classification?.group,
    classificationLevel: classification?.id,
    govEmploymentType: govEmploymentType?.value,
    govPositionType: govPositionType?.value,
    govContractorRoleSeniority: govContractorRoleSeniority?.value,
    govContractorType: govContractorType?.value,
    contractorFirmAgencyName,
    cafEmploymentType: cafEmploymentType?.value,
    cafForce: cafForce?.value,
    cafRank: cafRank?.value,
    workStreams: workStreams?.map((item) => item.id),
    supervisoryPosition,
    supervisedEmployees,
    supervisedEmployeesNumber,
    budgetManagement,
    annualBudgetAllocation,
    seniorManagementStatus,
    cSuiteRoleTitle: cSuiteRoleTitle?.value,
    otherCSuiteRoleTitle,
    details,
  };
};

/**
 * Massage API response into form values
 *
 * @param experienceType
 * @param experience
 * @returns
 */
interface ExperienceSkillRecord {
  details?: string | null;
}

interface ExperienceSkill extends IdReference {
  name: LocalizedString;
  experienceSkillRecord?: ExperienceSkillRecord | null;
}

export interface ExperienceFields
  extends
    SimpleAnyExperience,
    IdReference,
    AwardExperienceFields,
    CommunityDefaultValueFields,
    EducationExperienceFields,
    PersonalExperienceFields,
    WorkExperienceFields {
  skills?: ExperienceSkill[] | null;
}

export const experienceSkillsToFormSkills = (
  skills?: ExperienceSkill[] | null,
): FormSkills | undefined =>
  skills
    ? skills.map(({ id, name, experienceSkillRecord }) => ({
        skillId: id,
        name,
        details: experienceSkillRecord?.details ?? "",
      }))
    : undefined;

export const queryResultToDefaultValues = (
  experienceType: ExperienceType,
  experience: ExperienceFields,
): ExperienceDetailsDefaultValues & { experienceType: ExperienceType } => {
  let unsharedValues = {};
  if (isAwardExperience(experience)) {
    unsharedValues = getAwardExperienceDefaultValues(experience);
  }
  if (isCommunityExperience(experience)) {
    unsharedValues = getCommunityExperienceDefaultValues(experience);
  }
  if (isEducationExperience(experience)) {
    unsharedValues = getEducationExperienceDefaultValues(experience);
  }
  if (isPersonalExperience(experience)) {
    unsharedValues = getPersonalExperienceDefaultValues(experience);
  }
  if (isWorkExperience(experience)) {
    unsharedValues = getWorkExperienceDefaultValues(experience);
  }

  return {
    ...unsharedValues,
    skills: experienceSkillsToFormSkills(experience.skills),
    experienceType,
  };
};

export interface ExperienceName extends SimpleAnyExperience {
  title?: string | null;
  organization?: string | null;
  educationType?: Partial<GenericLocalizedEnum<EducationType>> | string | null;
  degreeType?: Partial<GenericLocalizedEnum<DegreeType>> | null;
  fellowshipType?: Partial<GenericLocalizedEnum<FellowshipType>> | null;
  otherFellowshipType?: string | null;
  otherEducationType?: string | null;
  areaOfStudy?: string | null;
  institution?: string | null;
  licenseOrAccreditation?: string | null;
  certification?: string | null;
  role?: string | null;
  employmentCategory?: LocalizedEnumValue<EmploymentCategory> | null;
  department?: {
    name?: LocalizedString | null;
  } | null;
  cafForce?: Partial<GenericLocalizedEnum<CafForce>> | null;
}

/**
 * Get the name of any experience type
 *
 * @param AnyExperience experience
 * @return string
 */
export const getExperienceName = <T extends ExperienceName>(
  experience: T,
  intl: IntlShape,
): string => {
  if (isAwardExperience(experience) || isPersonalExperience(experience)) {
    return experience.title ?? intl.formatMessage(commonMessages.notAvailable);
  }

  if (isCommunityExperience(experience)) {
    const { title, organization } = experience;
    return intl.formatMessage(experienceMessages.communityAt, {
      title,
      organization,
    });
  }

  if (isEducationExperience(experience)) {
    const {
      educationType: type,
      areaOfStudy,
      institution,
      otherEducationType,
      degreeType,
      fellowshipType,
      otherFellowshipType,
      licenseOrAccreditation,
      certification,
    } = experience;

    // shape of type changed at some point from string to object. this is an imperfect solution.
    if (typeof type === "string") {
      return intl.formatMessage(experienceMessages.educationAtWithoutType, {
        areaOfStudy,
        institution,
      });
    } else {
      let educationType = localizedString(type?.label, { intl });
      if (type?.value === EducationType.DegreeDiplomaCertificate) {
        educationType = degreeType
          ? localizedString(degreeType?.label, { intl })
          : educationType;
      } else if (type?.value === EducationType.Fellowship) {
        educationType =
          fellowshipType?.value === FellowshipType.Other
            ? (otherFellowshipType ??
              intl.formatMessage({
                defaultMessage: "Other type of fellowship",
                id: "CQhXfC",
                description:
                  "First part of education experience title for other type",
              }))
            : fellowshipType
              ? localizedString(fellowshipType?.label, { intl })
              : educationType;
      } else if (type?.value === EducationType.Other) {
        educationType =
          otherEducationType ??
          intl.formatMessage({
            defaultMessage: "Other type of education",
            id: "wrKBLf",
            description:
              "First part of education experience title for other type",
          });
      }

      let subject = areaOfStudy;
      if (type?.value === EducationType.ProfessionalCertification) {
        subject = certification;
      } else if (type?.value === EducationType.LicenseAccreditation) {
        subject = licenseOrAccreditation;
      }

      if (!subject) {
        return intl.formatMessage(
          experienceMessages.educationAtWithoutSubject,
          {
            educationType,
            institution,
          },
        );
      }
      return intl.formatMessage(experienceMessages.educationAt, {
        educationType,
        areaOfStudy: subject,
        institution,
      });
    }
  }

  if (isWorkExperience(experience)) {
    const { role, organization, employmentCategory, department, cafForce } =
      experience;
    switch (employmentCategory?.value) {
      case EmploymentCategory.ExternalOrganization:
        return intl.formatMessage(experienceMessages.workWith, {
          role,
          group: organization,
        });
      case EmploymentCategory.GovernmentOfCanada:
        return intl.formatMessage(experienceMessages.workWith, {
          role,
          group: localizedString(department?.name, { intl }),
        });
      case EmploymentCategory.CanadianArmedForces:
        return intl.formatMessage(experienceMessages.workWith, {
          role,
          group: localizedString(cafForce?.label, { intl }),
        });
      default:
        return intl.formatMessage(experienceMessages.workAt, {
          role,
          organization,
        });
    }
  }

  // We should never get here but just in case we do, return no provided
  return intl.formatMessage(commonMessages.notProvided);
};

export interface ExperienceOrganization extends SimpleAnyExperience {
  issuedBy?: string | null;
  organization?: string | null;
  institution?: string | null;
  employmentCategory?: LocalizedEnumValue<EmploymentCategory> | null;
  department?: {
    name?: Pick<LocalizedString, "localized"> | null;
  } | null;
  cafForce?: {
    label?: Pick<LocalizedString, "localized"> | null;
  } | null;
}

export const getExperienceOrganization = <T extends ExperienceOrganization>(
  experience: T,
  intl: IntlShape,
): string => {
  const notAvailable = intl.formatMessage(commonMessages.notAvailable);

  if (isAwardExperience(experience)) {
    return experience.issuedBy ?? notAvailable;
  }
  if (isEducationExperience(experience)) {
    return experience.institution ?? notAvailable;
  }
  if (isCommunityExperience(experience) || isPersonalExperience(experience)) {
    return experience.organization ?? notAvailable;
  }
  if (isWorkExperience(experience)) {
    switch (experience.employmentCategory?.value) {
      case EmploymentCategory.ExternalOrganization:
        return experience.organization ?? notAvailable;
      case EmploymentCategory.GovernmentOfCanada:
        return experience.department?.name?.localized ?? notAvailable;
      case EmploymentCategory.CanadianArmedForces:
        return experience.cafForce?.label?.localized ?? notAvailable;
    }
  }

  // This should be impossible
  return notAvailable;
};

/**
 * Get the name of any experience type
 *
 * @param AnyExperience experience
 * @return string|ReactNode
 */
export const getExperienceNameHtml = <T extends ExperienceName>(
  experience: T,
  intl: IntlShape,
) => {
  if (isAwardExperience(experience) || isPersonalExperience(experience)) {
    return <span className="font-bold">{experience.title}</span>;
  }

  if (isCommunityExperience(experience)) {
    const { title, organization } = experience;
    return intl.formatMessage(experienceMessages.communityAtHtml, {
      title,
      organization,
    });
  }

  if (isEducationExperience(experience)) {
    const {
      educationType: type,
      areaOfStudy,
      institution,
      otherEducationType,
      degreeType,
      fellowshipType,
      otherFellowshipType,
      licenseOrAccreditation,
      certification,
    } = experience;

    // shape of type changed at some point from string to object. this is an imperfect solution.
    if (typeof type === "string") {
      return intl.formatMessage(experienceMessages.educationAtWithoutTypeHtml, {
        areaOfStudy,
        institution,
      });
    } else {
      let educationType = localizedString(type?.label, { intl });
      if (type?.value === EducationType.DegreeDiplomaCertificate) {
        educationType = degreeType
          ? localizedString(degreeType?.label, { intl })
          : educationType;
      } else if (type?.value === EducationType.Fellowship) {
        educationType =
          fellowshipType?.value === FellowshipType.Other
            ? (otherFellowshipType ??
              intl.formatMessage({
                defaultMessage: "Other type of fellowship",
                id: "CQhXfC",
                description:
                  "First part of education experience title for other type",
              }))
            : fellowshipType
              ? localizedString(fellowshipType?.label, { intl })
              : educationType;
      } else if (type?.value === EducationType.Other) {
        educationType =
          otherEducationType ??
          intl.formatMessage({
            defaultMessage: "Other type of education",
            id: "wrKBLf",
            description:
              "First part of education experience title for other type",
          });
      }

      let subject = areaOfStudy;
      if (type?.value === EducationType.ProfessionalCertification) {
        subject = certification;
      } else if (type?.value === EducationType.LicenseAccreditation) {
        subject = licenseOrAccreditation;
      }

      if (!subject) {
        return intl.formatMessage(
          experienceMessages.educationAtWithoutSubjectHtml,
          {
            educationType,
            institution,
          },
        );
      }
      return intl.formatMessage(experienceMessages.educationAtHtml, {
        educationType,
        areaOfStudy: subject,
        institution,
      });
    }
  }

  if (isWorkExperience(experience)) {
    const { role, organization, employmentCategory, department, cafForce } =
      experience;
    switch (employmentCategory?.value) {
      case EmploymentCategory.ExternalOrganization:
        return intl.formatMessage(experienceMessages.workWithHtml, {
          role,
          group: organization,
        });
      case EmploymentCategory.GovernmentOfCanada:
        return intl.formatMessage(experienceMessages.workWithHtml, {
          role,
          group: localizedString(department?.name, { intl }),
        });
      case EmploymentCategory.CanadianArmedForces:
        return intl.formatMessage(experienceMessages.workWithHtml, {
          role,
          group: localizedString(cafForce?.label, { intl }),
        });
      default:
        return intl.formatMessage(experienceMessages.workAtHtml, {
          role,
          organization,
        });
    }
  }

  // We should never get here but just in case we do, return no provided
  return intl.formatMessage(commonMessages.notProvided);
};

export interface ExperienceDate extends SimpleAnyExperience {
  awardedDate?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  prospectiveEndDate?: string | null;
  status?: LocalizedEnumValue<EducationStatus> | null;
  educationType?: Partial<GenericLocalizedEnum<EducationType>> | string | null;
  govEmploymentType?: LocalizedEnumValue<GovEmployeeType> | null;
  govPositionType?: LocalizedEnumValue<GovPositionType> | null;
}

/**
 * Get the formatted date of any experience type
 *
 * @param {ExperienceDate} experience
 * @param {IntlShape} intl
 * @return {string|ReactNode}
 */
export const getExperienceDate = (
  experience: ExperienceDate,
  intl: IntlShape,
): undefined | ReactNode => {
  if (!experience) {
    return undefined;
  }

  if (isAwardExperience(experience)) {
    return experience.awardedDate
      ? formattedDate(experience.awardedDate, intl)
      : undefined;
  }

  const { startDate, endDate } = experience;

  if (isWorkExperience(experience)) {
    const isIndeterminate =
      experience.govEmploymentType?.value === GovEmployeeType.Indeterminate;
    const indeterminateActing =
      isIndeterminate &&
      experience.govPositionType?.value === GovPositionType.Acting;
    const indeterminateAssignment =
      isIndeterminate &&
      experience.govPositionType?.value === GovPositionType.Assignment;
    const indeterminateSecondment =
      isIndeterminate &&
      experience.govPositionType?.value === GovPositionType.Secondment;

    const todayDate = strToFormDate(new Date().toISOString());
    const expectedEndDate =
      endDate &&
      endDate >= todayDate &&
      (experience.govEmploymentType?.value === GovEmployeeType.Student ||
        experience.govEmploymentType?.value === GovEmployeeType.Casual ||
        experience.govEmploymentType?.value === GovEmployeeType.Term ||
        indeterminateActing ||
        indeterminateAssignment ||
        indeterminateSecondment);

    return expectedEndDate
      ? `${getDateRange({ startDate, endDate, intl })} (${getExperienceFormLabels(intl, "work").expectedEndDate})`
      : getDateRange({ startDate, endDate, intl });
  }

  if (isEducationExperience(experience)) {
    if (!startDate) {
      return intl.formatMessage({
        defaultMessage: "Not completed",
        id: "5TYx7Y",
        description: "Message that education experience was not completed",
      });
    }

    const educationType =
      typeof experience.educationType === "string"
        ? experience.educationType
        : experience.educationType?.value;
    const endDateOptional =
      educationType === EducationType.LicenseAccreditation ||
      educationType === EducationType.ProfessionalCertification;

    const inProgress = experience.status?.value === EducationStatus.InProgress;
    const educationEndDate = inProgress
      ? experience.prospectiveEndDate
      : endDate;

    if (!educationEndDate) {
      return endDateOptional
        ? formattedDate(startDate, intl)
        : intl.formatMessage(experienceMessages.dateRangeMissingEndDate, {
            startDate,
          });
    }

    const dateRange = getDateRange({
      startDate,
      endDate: educationEndDate,
      intl,
    });

    return inProgress
      ? `${dateRange} (${getExperienceFormLabels(intl, "education").expectedEndDate})`
      : dateRange;
  }

  return getDateRange({ startDate, endDate, intl });
};

interface ExperienceInfo {
  title: string;
  titleHtml: ReactNode;
  editPath?: string;
  typeMessage: ReactNode;
  icon: IconType;
  date?: ReactNode;
}

export interface ExperienceForInfo
  extends ExperienceName, ExperienceDate, IdReference {}

type UseExperienceInfo = (experience: ExperienceForInfo) => ExperienceInfo;

/**
 * Use experience info
 *
 * Returns information about an experience based
 * on the type
 *
 * @param ExperienceForInfo experience
 * @return
 */
export const useExperienceInfo: UseExperienceInfo = (experience) => {
  const intl = useIntl();
  const paths = useRoutes();
  const experienceType = deriveExperienceType(experience);
  const defaults = {
    title: intl.formatMessage(commonMessages.notProvided).toString(),
    titleHtml: intl.formatMessage(commonMessages.notProvided),
    typeMessage: intl.formatMessage(experienceMessages.unknown),
    icon: InformationCircleIcon,
  };

  if (!experienceType) return defaults;

  const typeMessages = new Map<ExperienceType, string>([
    ["award", intl.formatMessage(experienceMessages.award)],
    ["community", intl.formatMessage(experienceMessages.community)],
    ["education", intl.formatMessage(experienceMessages.education)],
    ["personal", intl.formatMessage(experienceMessages.personal)],
    ["work", intl.formatMessage(experienceMessages.work)],
  ]);

  const icons = new Map<ExperienceType, IconType>([
    ["award", StarIcon],
    ["community", UserGroupIcon],
    ["education", BookOpenIcon],
    ["personal", LightBulbIcon],
    ["work", BriefcaseIcon],
  ]);

  return {
    title: nodeToString(getExperienceName(experience, intl)) ?? defaults.title,
    titleHtml: getExperienceNameHtml(experience, intl),
    editPath: paths.editExperience(experience.id),
    typeMessage: typeMessages.get(experienceType) ?? defaults.typeMessage,
    icon: icons.get(experienceType) ?? defaults.icon,
    date: getExperienceDate(experience, intl),
  };
};

export interface ExperienceOrganization extends SimpleAnyExperience {
  issuedBy?: string | null;
  organization?: string | null;
  institution?: string | null;
}

/**
 * Returns a unique array of organization or similar names pulled from all experiences except personal
 *
 * @param experiences ExperienceOrganization
 * @return string[]
 */
export const organizationSuggestionsFromExperiences = (
  experiences: ExperienceOrganization[],
): string[] => {
  const organizationsForAutocomplete = experiences.map((exp) => {
    if (isAwardExperience(exp)) {
      return exp.issuedBy;
    }
    if (isCommunityExperience(exp)) {
      return exp.organization;
    }
    if (isEducationExperience(exp)) {
      return exp.institution;
    }
    if (isPersonalExperience(exp)) {
      return exp.organization;
    }
    if (isWorkExperience(exp)) {
      return exp.organization;
    }
    return undefined;
  });
  const organizationsForAutocompleteFiltered: string[] = unpackMaybes(
    organizationsForAutocomplete,
  );

  return uniqueItems(organizationsForAutocompleteFiltered);
};

export const experienceDurationMonths = (
  experience: ExperienceForDate,
): number => {
  if (experience.__typename == null || experience.__typename == undefined) {
    return 0;
  }
  if (isAwardExperience(experience)) {
    // award experiences don't have a date range
    return 0;
  }
  if (
    isCommunityExperience(experience) ||
    isEducationExperience(experience) ||
    isPersonalExperience(experience) ||
    isWorkExperience(experience)
  ) {
    // if missing start date, we can't do anything with it
    if (empty(experience.startDate)) {
      defaultLogger.warning(
        "Tried to get the duration of an experience with no start date",
      );
      return 0;
    }

    const startDate = parseISO(experience.startDate);
    const endDate =
      !empty(experience.endDate) && isPast(experience.endDate)
        ? parseISO(experience.endDate)
        : new Date().toLocaleDateString(); // if end date is unknown or in the future, calculate duration based on ending today

    const completeMonths = differenceInMonths(endDate, startDate);
    // add an extra month to account for the final, incomplete month
    const ceilingMonths = completeMonths + 1;

    return ceilingMonths;
  }
  return 0;
};

export const formatDurationMonths = (
  durationMonths: number,
  intl: IntlShape,
): string => {
  const yearCount = Math.floor(durationMonths / 12);
  const monthCount = durationMonths % 12;

  if (yearCount > 0) {
    return intl.formatMessage(
      {
        defaultMessage:
          "{yearCount, plural,one {# year} other {# years}}, {monthCount, plural, one {# month} other {# months}}",
        id: "MrfPJb",
        description: "A duration of a certain number of years and months",
      },
      {
        yearCount,
        monthCount,
      },
    );
  }

  return intl.formatMessage(
    {
      defaultMessage: "{monthCount, plural, one {# month} other {# months}}",
      id: "dkXjDY",
      description: "A duration of a certain number of months",
    },
    {
      monthCount,
    },
  );
};

export const experiencesDurationMonths = (
  experiences: ExperienceForDate[],
): number =>
  experiences
    .map((experience) => experienceDurationMonths(experience))
    .reduce((acc, months) => acc + months, 0);

interface SnapshotSkill extends IdReference {
  key: string;
  name: LocalizedString;
  category: GenericLocalizedEnum<SkillCategory>;
  experienceSkillRecord?: ExperienceSkillRecord | null;
}

export interface SnapshotExperience extends SimpleAnyExperience, IdReference {
  details?: string | null;
  deletedDate?: string | null;
  experienceSkillRecord?: ExperienceSkillRecord | null;
  skills?: SnapshotSkill[] | null;
}

export const getGovernmentPositionTypeLabel = (
  type: GovPositionType,
  intl: IntlShape,
): string => {
  const typeMessages = new Map<GovPositionType, string>([
    [GovPositionType.Acting, intl.formatMessage(experienceMessages.roleActing)],
    [
      GovPositionType.Assignment,
      intl.formatMessage(experienceMessages.roleAssignment),
    ],
    [
      GovPositionType.Secondment,
      intl.formatMessage(experienceMessages.roleSecondment),
    ],
    [
      GovPositionType.Substantive,
      intl.formatMessage(experienceMessages.roleSubstantive),
    ],
  ]);

  return typeMessages.get(type) ?? "";
};
