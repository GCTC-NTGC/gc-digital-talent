import { graphql } from "@gc-digital-talent/graphql";

const Application_PoolCandidateFragment = graphql(/* GraphQL */ `
  fragment Application_PoolCandidate on PoolCandidate {
    id
    submittedAt

    ...ApplicationSnapshot
    ...DeleteApplicationDialog

    user {
      ...ProfileWorkPreferences
      ...ProfileDiversityEquityInclusion
      ...ProfileCitizenVeteranPriority
      ...ProfileLanguageProfile
      ...ProfilePersonalInformation
      id
      firstName
      lastName
      email
      isEmailVerified
      telephone
      preferredLang {
        value
        label {
          localized
        }
      }
      preferredLanguageForInterview {
        value
        label {
          localized
        }
      }
      preferredLanguageForExam {
        value
        label {
          localized
        }
      }
      currentProvince {
        value
        label {
          localized
        }
      }
      currentCity
      citizenship {
        value
        label {
          localized
        }
      }
      lookingForEnglish
      lookingForFrench
      lookingForBilingual
      firstOfficialLanguage {
        value
        label {
          localized
        }
      }
      secondLanguageExamCompleted
      secondLanguageExamValidity
      comprehensionLevel {
        value
        label {
          localized
        }
      }
      writtenLevel {
        value
        label {
          localized
        }
      }
      verbalLevel {
        value
        label {
          localized
        }
      }
      estimatedLanguageAbility {
        value
        label {
          localized
        }
      }
      isGovEmployee
      govEmployeeType {
        value
        label {
          localized
        }
      }
      armedForcesStatus {
        value
        label {
          localized
        }
      }
      hasPriorityEntitlement
      priorityNumber
      isProfileComplete
      department {
        id
        departmentNumber
        name {
          localized
        }
      }
      currentClassification {
        id
        group
        level
        name {
          localized
        }
      }
      isWoman
      hasDisability
      indigenousCommunities {
        value
        label {
          localized
        }
      }
      indigenousDeclarationSignature
      isVisibleMinority
      hasDiploma
      locationPreferences {
        value
        label {
          localized
        }
      }
      flexibleWorkLocations {
        value
        label {
          localized
        }
      }
      locationExemptions
      acceptedOperationalRequirements {
        value
        label {
          localized
        }
      }
      positionDuration
      experiences {
        id
        ...ExperienceCard
        ...ExperienceListCard
        ...SkillTreeExperience
        ...ApplicationSkillsExperience
      }
      workEmail
      isWorkEmailVerified
    }
    pool {
      id
      name {
        localized
      }
      workStream {
        id
        name {
          localized
        }
      }
      closingDate
      language {
        value
        label {
          localized
        }
      }
      classification {
        id
        group
        level
        groupAndLevel
        displayName
      }
      poolSkills {
        id
        type {
          value
          label {
            localized
          }
        }
        skill {
          id
          key
          category {
            value
            label {
              localized
            }
          }
          name {
            localized
          }
          description {
            localized
          }
          keywords {
            en
            fr
          }
        }
      }
      screeningQuestions {
        id
        question {
          localized
        }
      }
      generalQuestions {
        id
        question {
          localized
        }
      }
      areaOfSelection {
        value
        label {
          localized
        }
      }
    }
    educationRequirementOption {
      value
      label {
        localized
      }
    }
    educationRequirementExperiences {
      id
      ...ExperienceCard
      ...SkillTreeExperience
      ...ApplicationSkillsExperience
    }
    submittedSteps
    screeningQuestionResponses {
      id
      answer
      screeningQuestion {
        id
        question {
          localized
        }
      }
    }
    generalQuestionResponses {
      id
      answer
      generalQuestion {
        id
        question {
          localized
        }
      }
    }
    signature
    isSpecialApplication
  }
`);

export default Application_PoolCandidateFragment;
