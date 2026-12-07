import type { LocalizedString } from "@gc-digital-talent/graphql";
import {
  ApplicationStatus,
  AwardedScope,
  AwardedTo,
  CandidateRemovalReason,
  CandidateStatus,
  EvaluatedLanguageAbility,
  FlexibleWorkLocation,
  PlacementType,
  PoolLanguage,
  PoolOpportunityLength,
  PriorityWeight,
  PauseReferralsLength,
  ScreeningStage,
  SecurityStatus,
  WorkRegion,
  TalentRequestStatus,
  TalentRequestTrackedUserStatus,
  TalentRequestReason,
  PoolAreaOfSelection,
  PoolPublishedRange,
  LanguageAbility,
  SalaryRange,
  ProcessIntent,
  NumberOfPositions,
  OfficePresence,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";

export interface GenericLocalizedEnum<T> {
  value: T;
  label: LocalizedString;
}

export type LocalizedEnumValue<T> = Pick<GenericLocalizedEnum<T>, "value">;

/**
 * Sorts an array of localized enums where we know the value (not just a string)
 * based on a sorted array of values
 *
 * @param orderArray - Array with target sorting of values
 * @param localizedEnumArray  - Array of localized enums to be sorted
 * @returns The sorted array of localized enums
 */
export function sortLocalizedEnumOptions<T extends string>(
  orderArray: string[],
  localizedEnumArray?: GenericLocalizedEnum<T>[],
) {
  return unpackMaybes(localizedEnumArray).sort(
    (a, b) => orderArray.indexOf(a.value) - orderArray.indexOf(b.value),
  );
}

export const ENUM_SORT_ORDER = {
  APPLICATION_STATUS: [
    ApplicationStatus.Draft,
    ApplicationStatus.ToAssess,
    ApplicationStatus.Qualified,
    ApplicationStatus.Disqualified,
    ApplicationStatus.Removed,
  ],
  AWARDED_SCOPE: [
    AwardedScope.Local,
    AwardedScope.Community,
    AwardedScope.SubOrganizational,
    AwardedScope.Organizational,
    AwardedScope.Provincial,
    AwardedScope.National,
    AwardedScope.International,
  ],
  AWARDED_TO: [
    AwardedTo.Me,
    AwardedTo.MyTeam,
    AwardedTo.MyProject,
    AwardedTo.MyOrganization,
  ],
  CANDIDATE_STATUS: [
    CandidateStatus.Draft,
    CandidateStatus.Received,
    CandidateStatus.UnderReview,
    CandidateStatus.ApplicationReviewed,
    CandidateStatus.UnderAssessment,
    CandidateStatus.Qualified,
    CandidateStatus.Unsuccessful,
    CandidateStatus.Expired,
    null,
  ],
  EVALUATED_LANGUAGE_ABILITY: [
    EvaluatedLanguageAbility.P,
    EvaluatedLanguageAbility.E,
    EvaluatedLanguageAbility.C,
    EvaluatedLanguageAbility.B,
    EvaluatedLanguageAbility.A,
    EvaluatedLanguageAbility.X,
    EvaluatedLanguageAbility.NotAssessed,
  ],
  FLEXIBLE_WORK_LOCATION: [
    FlexibleWorkLocation.Remote,
    FlexibleWorkLocation.Hybrid,
    FlexibleWorkLocation.Onsite,
  ],
  KNOWN_NUMBER_OF_POSITIONS: [
    NumberOfPositions.Specified,
    NumberOfPositions.Unspecified,
  ],
  LANGUAGE_ABILITY: [
    LanguageAbility.English,
    LanguageAbility.French,
    LanguageAbility.Bilingual,
  ],
  POOL_OPPORTUNITY_LENGTH: [
    PoolOpportunityLength.TermSixMonths,
    PoolOpportunityLength.TermOneYear,
    PoolOpportunityLength.TermTwoYears,
    PoolOpportunityLength.Indeterminate,
    PoolOpportunityLength.Various,
  ],
  OFFICE_PRESENCE: [
    OfficePresence.OnSite,
    OfficePresence.Hybrid,
    OfficePresence.Remote,
  ],
  PLACEMENT_TYPE: [
    PlacementType.NotPlaced,
    PlacementType.UnderConsideration,
    PlacementType.PlacedTentative,
    PlacementType.PlacedCasual,
    PlacementType.PlacedTerm,
    PlacementType.PlacedActing,
    PlacementType.PlacedIndeterminate,
  ],
  POOL_AREA_OF_SELECTION: [
    PoolAreaOfSelection.Public,
    PoolAreaOfSelection.Employees,
  ],
  POOL_LANGUAGE: [
    PoolLanguage.Various,
    PoolLanguage.English,
    PoolLanguage.French,
    PoolLanguage.VariousBilingual,
    PoolLanguage.BilingualIntermediate,
    PoolLanguage.BilingualAdvanced,
  ],
  POOL_PUBLISHED_RANGE: [
    PoolPublishedRange.Under_48Hours,
    PoolPublishedRange.Under_30Days,
    PoolPublishedRange.Over_30Days,
  ],
  PRIORITY_WEIGHT: [
    PriorityWeight.PriorityEntitlement,
    PriorityWeight.Veteran,
    PriorityWeight.CitizenOrPermanentResident,
    PriorityWeight.Other,
  ],
  PROCESS_INTENT: [
    ProcessIntent.SpecificPositions,
    ProcessIntent.PoolCandidates,
    ProcessIntent.Anticipatory,
  ],
  REMOVAL_REASON: [
    CandidateRemovalReason.RequestedToBeWithdrawn,
    CandidateRemovalReason.NotResponsive,
    CandidateRemovalReason.Ineligible,
    CandidateRemovalReason.Other,
  ],
  SALARY_RANGE: [
    SalaryRange.Between_0_39999,
    SalaryRange.Between_40000_59999,
    SalaryRange.Between_60000_79999,
    SalaryRange.Between_80000_99999,
    SalaryRange.Between_100000_119999,
    SalaryRange.Over_120000,
  ],
  SECURITY_STATUS: [
    SecurityStatus.Reliability,
    SecurityStatus.Secret,
    SecurityStatus.TopSecret,
  ],
  SCREENING_STAGE: [
    ScreeningStage.NewApplication,
    ScreeningStage.ApplicationReview,
    ScreeningStage.ScreenedIn,
    ScreeningStage.UnderAssessment,
  ],
  SECURITY_STATUS: [
    SecurityStatus.Reliability,
    SecurityStatus.Secret,
    SecurityStatus.TopSecret,
  ],
  TALENT_REQUEST_REASON: [
    TalentRequestReason.ImmediateHire,
    TalentRequestReason.UpcomingNeed,
    TalentRequestReason.GeneralInterest,
    TalentRequestReason.RequiredByDirective,
  ],
  TALENT_REQUEST_STATUS: [
    TalentRequestStatus.New,
    TalentRequestStatus.InProgress,
    TalentRequestStatus.Completed,
  ],
  WORK_REGION: [
    WorkRegion.Telework,
    WorkRegion.NationalCapital,
    WorkRegion.Atlantic,
    WorkRegion.Quebec,
    WorkRegion.Ontario,
    WorkRegion.North,
    WorkRegion.Prairie,
    WorkRegion.BritishColumbia,
  ],
  PAUSE_REFERRALS_LENGTH: [
    PauseReferralsLength.OneMonth,
    PauseReferralsLength.ThreeMonths,
    PauseReferralsLength.SixMonths,
    PauseReferralsLength.OneYear,
    PauseReferralsLength.UntilExpiry,
    PauseReferralsLength.Other,
  ],
  TRACKED_USER_STATUS: [
    TalentRequestTrackedUserStatus.Referred,
    TalentRequestTrackedUserStatus.NotReferred,
    TalentRequestTrackedUserStatus.Selected,
    TalentRequestTrackedUserStatus.NotSelected,
  ],
};

/**
 * Filters and narrows a list of GraphQL enum option objects to only those matching the queried enum type.
 *
 * @template T - The union type of all possible enum option objects (from codegen).
 * @template EnumName - The enum name you queried for, as a string (e.g., 'CafRank').
 * @param options - The array of enum option objects returned from your GraphQL query.
 * @param enumName - The enum name as passed to your query (e.g., 'CafRank').
 * @returns - The filtered and type-narrowed array containing only objects for the requested enum.
 */
export function narrowEnumType<
  T extends { __typename?: string },
  EnumName extends string,
>(
  items: readonly T[],
  enumName: EnumName,
): Extract<T, { __typename?: `Localized${EnumName}` }>[] {
  const typename = `Localized${enumName}` as const;
  return items.filter(
    (item): item is Extract<T, { __typename?: `Localized${EnumName}` }> =>
      typeof item.__typename === "string" && item.__typename === typename,
  );
}
