import { defineMessage, useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";

import { localizedEnumToOptions } from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  NineBoxRating,
  TalentNominationLateralMovementOption,
} from "@gc-digital-talent/graphql";
import { sortAlphaBy, unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  narrowEnumType,
} from "@gc-digital-talent/i18n";
import { Accordion, Ul } from "@gc-digital-talent/ui";

import BoolCheckIcon from "~/components/BoolCheckIcon/BoolCheckIcon";
import FieldDisplay from "~/components/FieldDisplay/FieldDisplay";
import adminMessages from "~/messages/adminMessages";
import { getFullNameLabel } from "~/utils/nameUtils";

import nominationLabels from "../../NominateTalent/labels";
import { formMessages } from "../messages";

const performanceLabels: Record<NineBoxRating, MessageDescriptor> = {
  [NineBoxRating.Low]: nominationLabels.lowPerformance,
  [NineBoxRating.Moderate]: nominationLabels.moderatePerformance,
  [NineBoxRating.High]: nominationLabels.highPerformance,
};

const leadershipPotentialLabels: Record<NineBoxRating, MessageDescriptor> = {
  [NineBoxRating.Low]: nominationLabels.lowPotential,
  [NineBoxRating.Moderate]: nominationLabels.moderatePotential,
  [NineBoxRating.High]: nominationLabels.highPotential,
};

const TalentNominationAccordionItemOptions_Fragment = graphql(/* GraphQL */ `
  fragment TalentNominationAccordionItemOptions on Query {
    talentNominationLateralMovementOptions: localizedEnumOptions(
      enumName: "TalentNominationLateralMovementOption"
    ) {
      ... on LocalizedTalentNominationLateralMovementOption {
        value
        label {
          localized
        }
      }
    }
  }
`);

const TalentNominationAccordionItem_Fragment = graphql(/* GraphQL */ `
  fragment TalentNominationAccordionItem on TalentNomination {
    id

    talentNominationEvent {
      communityDevelopmentPrograms(trashed: WITH) {
        developmentProgram {
          id
          name {
            localized
          }
        }
      }
      includeLeadershipCompetencies
      includeNineBox
    }

    nineBoxPerformance {
      value
    }
    nineBoxLeadershipPotential {
      value
    }

    nominatorFallbackName
    nominator {
      firstName
      lastName
    }

    nominateForAdvancement
    nominateForLateralMovement
    nominateForDevelopmentPrograms

    advancementReference {
      workEmail
      firstName
      lastName
      role
      department {
        name {
          localized
        }
      }
      classification {
        groupAndLevel
      }
    }
    advancementReferenceFallbackWorkEmail
    advancementReferenceFallbackName
    advancementReferenceFallbackClassification {
      groupAndLevel
    }
    advancementReferenceFallbackDepartment {
      name {
        localized
      }
    }
    advancementClassifications {
      id
      groupAndLevel
    }

    lateralMovementOptions {
      value
      label {
        localized
      }
    }
    lateralMovementOptionsOther

    communityDevelopmentPrograms(trashed: WITH) {
      developmentProgram {
        id
        name {
          localized
        }
      }
    }
    developmentProgramOptionsOther

    nominationRationale

    skills {
      id
      name {
        localized
      }
    }

    additionalComments
  }
`);

interface TalentNominationAccordionItemProps {
  query: FragmentType<typeof TalentNominationAccordionItem_Fragment>;
  optionsQuery: FragmentType<
    typeof TalentNominationAccordionItemOptions_Fragment
  >;
}

const TalentNominationAccordionItem = ({
  query,
  optionsQuery,
  ...rest
}: TalentNominationAccordionItemProps) => {
  const intl = useIntl();
  const talentNomination = getFragment(
    TalentNominationAccordionItem_Fragment,
    query,
  );
  const options = getFragment(
    TalentNominationAccordionItemOptions_Fragment,
    optionsQuery,
  );

  const advancementStatusDescription = talentNomination.nominateForAdvancement
    ? defineMessage({
        defaultMessage: "Advancement<hidden> nomination approved</hidden>",
        id: "fhDfQt",
        description:
          "Status description when the nomination includes the advancement option",
      })
    : defineMessage({
        defaultMessage: "Advancement<hidden> nomination not supported</hidden>",
        id: "BVlGhZ",
        description:
          "Status description when the nomination doest not include the advancement option",
      });

  const lateralMovementStatusDescription =
    talentNomination.nominateForLateralMovement
      ? defineMessage({
          defaultMessage:
            "Lateral movement<hidden> nomination approved</hidden>",
          id: "G4TRsY",
          description:
            "Status description when the nomination includes the lateral movement option",
        })
      : defineMessage({
          defaultMessage:
            "Lateral movement<hidden> nomination not supported</hidden>",
          id: "yMYKzr",
          description:
            "Status description when the nomination doest not include the lateral movement option",
        });

  const developmentProgramsStatusDescription =
    talentNomination.nominateForDevelopmentPrograms
      ? defineMessage({
          defaultMessage:
            "Development programs<hidden> nomination approved</hidden>",
          id: "cwsyfz",
          description:
            "Status description when the nomination includes the development programs option",
        })
      : defineMessage({
          defaultMessage:
            "Development programs<hidden> nomination not supported</hidden>",
          id: "/rcZF1",
          description:
            "Status description when the nomination doest not include the development programs option",
        });

  const advancementReferenceIsAUser = !!talentNomination.advancementReference;

  const sortedAdvancementClassifications = unpackMaybes(
    talentNomination.advancementClassifications,
  ).sort(sortAlphaBy((c) => c.groupAndLevel));

  const lateralMovementOptionValuesInThisNomination =
    talentNomination.lateralMovementOptions?.map((option) => option.value) ??
    [];

  // I don't actually need a set of options but the sort is handy
  const lateralMovementListItems = localizedEnumToOptions(
    narrowEnumType(
      unpackMaybes(options?.talentNominationLateralMovementOptions),
      "TalentNominationLateralMovementOption",
    ),
    intl,
    [
      TalentNominationLateralMovementOption.SmallDepartment,
      TalentNominationLateralMovementOption.LargeDepartment,
      TalentNominationLateralMovementOption.CentralDepartment,
      TalentNominationLateralMovementOption.NewDepartment,
      TalentNominationLateralMovementOption.ProgramExperience,
      TalentNominationLateralMovementOption.PolicyExperience,
      TalentNominationLateralMovementOption.Other,
    ],
  ).map((option) => ({
    key: option.value,
    value: lateralMovementOptionValuesInThisNomination.includes(
      option.value as TalentNominationLateralMovementOption,
    ),
    label: option.label,
  }));

  const developmentProgramIdsInThisNomination =
    talentNomination.communityDevelopmentPrograms?.map(
      (cdp) => cdp.developmentProgram.id,
    ) ?? [];

  const developmentProgramListItems =
    talentNomination.talentNominationEvent.communityDevelopmentPrograms?.map(
      (cdp) => ({
        key: cdp.developmentProgram.id,
        value: developmentProgramIdsInThisNomination.includes(
          cdp.developmentProgram.id,
        ),
        label: localizedString(cdp.developmentProgram.name?.localized, {
          intl,
          fallback: intl.formatMessage(commonMessages.notFound),
        }),
      }),
    ) ?? [];

  // OTHER is not a real development program so we have to add a fake option
  developmentProgramListItems.push({
    key: "OTHER",
    value: !!talentNomination.developmentProgramOptionsOther,
    label: intl.formatMessage(commonMessages.other),
  });

  const skillListItems =
    unpackMaybes(talentNomination.skills).map((skill) => ({
      key: skill.id,
      label: localizedString(skill.name.localized, {
        intl,
        fallback: intl.formatMessage(commonMessages.notFound),
      }),
    })) ?? [];
  skillListItems.sort((a, b) => a.label.localeCompare(b.label));

  let nominatorName =
    talentNomination?.nominatorFallbackName ??
    intl.formatMessage(commonMessages.notProvided);
  if (talentNomination?.nominator) {
    nominatorName = getFullNameLabel(
      talentNomination.nominator.firstName,
      talentNomination.nominator.lastName,
      intl,
    );
  }

  const notFound = intl.formatMessage(commonMessages.notFound);

  const performance = talentNomination.nineBoxPerformance?.value;
  const leadershipPotential =
    talentNomination.nineBoxLeadershipPotential?.value;

  return (
    <Accordion.Item value={talentNomination.id} {...rest}>
      <Accordion.Trigger as="h3">
        {intl.formatMessage(
          {
            defaultMessage: "Nominated by {name}",
            id: "9SSreE",
            description: "Nomination group accordion trigger title ",
          },
          {
            name: nominatorName,
          },
        )}
      </Accordion.Trigger>
      <Accordion.MetaData
        metadata={[
          {
            key: "nominateForAdvancement",
            type: "status_item",
            label: intl.formatMessage(advancementStatusDescription),
            status: talentNomination.nominateForAdvancement
              ? "selected"
              : "declined",
          },
          {
            key: "nominateForLateralMovement",
            type: "status_item",
            label: intl.formatMessage(lateralMovementStatusDescription),
            status: talentNomination.nominateForLateralMovement
              ? "selected"
              : "declined",
          },
          {
            key: "nominateForDevelopmentPrograms",
            type: "status_item",
            label: intl.formatMessage(developmentProgramsStatusDescription),
            status: talentNomination.nominateForDevelopmentPrograms
              ? "selected"
              : "declined",
          },
        ]}
      />
      <Accordion.Content>
        {/* fields only rendered if nominated for advancement */}
        {talentNomination.nominateForAdvancement ? (
          <Accordion.Root mode="simple" type="multiple">
            <Accordion.Item value="Secondary reference for advancement">
              <Accordion.Trigger
                as="h4"
                subtitle={intl.formatMessage({
                  defaultMessage:
                    "A nomination for advancement requires that the nominator provide a secondary reference. If the reference's work email matched a profile on the platform, we used their most recent information. If we couldn't find a match, the nominator provided basic contact information.",
                  id: "t3lsT1",
                  description: "Trigger subtitle for advancement reference",
                })}
              >
                {intl.formatMessage({
                  defaultMessage: "Secondary reference for advancement",
                  id: "Lwz/VQ",
                  description: "Trigger title for advancement reference",
                })}
              </Accordion.Trigger>
              <Accordion.Content>
                <div className="grid gap-6 xs:grid-cols-2">
                  <FieldDisplay
                    label={intl.formatMessage(nominationLabels.referencesName)}
                  >
                    {(advancementReferenceIsAUser
                      ? getFullNameLabel(
                          talentNomination.advancementReference?.firstName,
                          talentNomination.advancementReference?.lastName,
                          intl,
                        )
                      : talentNomination.advancementReferenceFallbackName) ??
                      intl.formatMessage(commonMessages.notFound)}
                  </FieldDisplay>
                  <FieldDisplay
                    label={intl.formatMessage(
                      nominationLabels.referencesWorkEmail,
                    )}
                  >
                    {(advancementReferenceIsAUser
                      ? talentNomination.advancementReference?.workEmail
                      : talentNomination.advancementReferenceFallbackWorkEmail) ??
                      intl.formatMessage(commonMessages.notFound)}
                  </FieldDisplay>
                  <FieldDisplay
                    label={intl.formatMessage(
                      nominationLabels.referencesClassification,
                    )}
                  >
                    {advancementReferenceIsAUser
                      ? (talentNomination.advancementReference?.classification
                          ?.groupAndLevel ?? notFound)
                      : (talentNomination
                          .advancementReferenceFallbackClassification
                          ?.groupAndLevel ?? notFound)}
                  </FieldDisplay>
                  <FieldDisplay
                    label={intl.formatMessage(
                      nominationLabels.referencesDepartment,
                    )}
                  >
                    {(advancementReferenceIsAUser
                      ? talentNomination.advancementReference?.department?.name
                          .localized
                      : talentNomination.advancementReferenceFallbackDepartment
                          ?.name.localized) ??
                      intl.formatMessage(commonMessages.notFound)}
                  </FieldDisplay>
                  <FieldDisplay
                    label={intl.formatMessage(
                      nominationLabels.recommendedAdvancementClassifications,
                    )}
                    className="xs:col-span-2"
                  >
                    {sortedAdvancementClassifications?.length ? (
                      <Ul space="md">
                        {sortedAdvancementClassifications.map((c) => (
                          <li key={c.id}>{c.groupAndLevel}</li>
                        ))}
                      </Ul>
                    ) : (
                      intl.formatMessage(commonMessages.notProvided)
                    )}
                  </FieldDisplay>
                </div>
              </Accordion.Content>
            </Accordion.Item>
          </Accordion.Root>
        ) : null}

        {/* fields only rendered if nominated for lateral movement */}
        {talentNomination.nominateForLateralMovement ? (
          <Accordion.Root mode="simple" type="multiple">
            <Accordion.Item value="Lateral movement options">
              <Accordion.Trigger
                as="h4"
                subtitle={intl.formatMessage({
                  defaultMessage:
                    "A nomination for lateral movement requires the nominator to recommend one or more types of experience for the nominee.",
                  id: "HhL+EB",
                  description: "Trigger subtitle for lateral movement",
                })}
              >
                {intl.formatMessage({
                  defaultMessage: "Lateral movement options",
                  id: "ohS7IA",
                  description: "Trigger title for lateral movement",
                })}
              </Accordion.Trigger>
              <Accordion.Content>
                <div className="grid gap-6 xs:grid-cols-2">
                  <FieldDisplay
                    label={intl.formatMessage(
                      formMessages.lateralMovementOptions,
                    )}
                  >
                    {lateralMovementListItems.length > 0 ? (
                      <Ul space="sm" unStyled>
                        {lateralMovementListItems.map((item) => (
                          <li key={item.key}>
                            <BoolCheckIcon value={item.value}>
                              {item.label}
                            </BoolCheckIcon>
                          </li>
                        ))}
                      </Ul>
                    ) : null}
                  </FieldDisplay>
                  {/* only display the OTHER option if it is selected */}
                  {lateralMovementOptionValuesInThisNomination.includes(
                    TalentNominationLateralMovementOption.Other,
                  ) ? (
                    <FieldDisplay
                      label={intl.formatMessage(commonMessages.other)}
                    >
                      {talentNomination.lateralMovementOptionsOther ? (
                        <BoolCheckIcon value={true}>
                          {talentNomination.lateralMovementOptionsOther}
                        </BoolCheckIcon>
                      ) : (
                        intl.formatMessage(commonMessages.notFound)
                      )}
                    </FieldDisplay>
                  ) : null}
                </div>
              </Accordion.Content>
            </Accordion.Item>
          </Accordion.Root>
        ) : null}

        {/* fields only rendered if nominated for development programs */}
        {talentNomination.nominateForDevelopmentPrograms ? (
          <Accordion.Root mode="simple" type="multiple">
            <Accordion.Item value="Recommended development opportunities">
              <Accordion.Trigger
                as="h4"
                subtitle={intl.formatMessage({
                  defaultMessage:
                    "A nomination for development programs requires the nominator to select which of the training and development programs offered by the functional community would benefit the nominee.",
                  id: "x1oBLr",
                  description: "Trigger subtitle for development programs",
                })}
              >
                {intl.formatMessage(
                  adminMessages.developmentOpportunitiesRecommended,
                )}
              </Accordion.Trigger>
              <Accordion.Content>
                <div className="grid gap-6">
                  <FieldDisplay
                    label={intl.formatMessage(formMessages.developmentPrograms)}
                  >
                    {developmentProgramListItems.length > 0 ? (
                      <Ul space="sm" unStyled>
                        {developmentProgramListItems.map((item) => (
                          <li key={item.key}>
                            <BoolCheckIcon value={item.value}>
                              {item.label}
                            </BoolCheckIcon>
                          </li>
                        ))}
                      </Ul>
                    ) : null}
                  </FieldDisplay>
                  {/* only display the OTHER option if it is selected */}
                  {talentNomination.developmentProgramOptionsOther ? (
                    <FieldDisplay
                      label={intl.formatMessage(commonMessages.other)}
                    >
                      <BoolCheckIcon value={true}>
                        {talentNomination.developmentProgramOptionsOther}
                      </BoolCheckIcon>
                    </FieldDisplay>
                  ) : null}
                </div>
              </Accordion.Content>
            </Accordion.Item>
          </Accordion.Root>
        ) : null}

        {/* nine-box fields only displayed if enabled for the event */}
        {talentNomination.talentNominationEvent.includeNineBox ? (
          <>
            <FieldDisplay
              className="my-6"
              label={intl.formatMessage(nominationLabels.nomineePerformance)}
            >
              {performance
                ? intl.formatMessage(performanceLabels[performance])
                : notFound}
            </FieldDisplay>
            <FieldDisplay
              className="my-6"
              label={intl.formatMessage(
                nominationLabels.nomineeLeadershipPotential,
              )}
            >
              {leadershipPotential
                ? intl.formatMessage(
                    leadershipPotentialLabels[leadershipPotential],
                  )
                : notFound}
            </FieldDisplay>
          </>
        ) : null}

        <FieldDisplay
          label={intl.formatMessage(formMessages.rationale)}
          className="my-6"
        >
          {talentNomination.nominationRationale ??
            intl.formatMessage(commonMessages.notFound)}
        </FieldDisplay>

        {/* leadership competencies only displayed if enabled for the event */}
        {talentNomination.talentNominationEvent
          .includeLeadershipCompetencies ? (
          <FieldDisplay
            className="my-6"
            label={intl.formatMessage(nominationLabels.leadershipCompetencies)}
          >
            {skillListItems.length > 0 ? (
              <Ul space="md" className="mt-1.5">
                {skillListItems.map((skill) => (
                  <li key={skill.key}>{skill.label}</li>
                ))}
              </Ul>
            ) : (
              intl.formatMessage(commonMessages.notFound)
            )}
          </FieldDisplay>
        ) : null}

        <FieldDisplay
          label={intl.formatMessage(nominationLabels.additionalComments)}
        >
          {talentNomination.additionalComments ??
            intl.formatMessage(commonMessages.notProvided)}
        </FieldDisplay>
      </Accordion.Content>
    </Accordion.Item>
  );
};

export default TalentNominationAccordionItem;
