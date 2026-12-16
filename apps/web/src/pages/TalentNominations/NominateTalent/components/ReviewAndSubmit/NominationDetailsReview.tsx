import { useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";

import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  NineBoxRating,
  TalentNominationStep,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";
import { Ul } from "@gc-digital-talent/ui";

import BoolCheckIcon from "~/components/BoolCheckIcon/BoolCheckIcon";
import FieldDisplay from "~/components/FieldDisplay/FieldDisplay";
import adminMessages from "~/messages/adminMessages";
import { getFullNameLabel } from "~/utils/nameUtils";

import labels from "../../labels";
import messages from "../../messages";
import ReviewHeading from "./ReviewHeading";

interface ListItem {
  key: string;
  name: string;
}

const performanceLabels: Record<NineBoxRating, MessageDescriptor> = {
  [NineBoxRating.Low]: labels.lowPerformance,
  [NineBoxRating.Moderate]: labels.moderatePerformance,
  [NineBoxRating.High]: labels.highPerformance,
};

const leadershipPotentialLabels: Record<NineBoxRating, MessageDescriptor> = {
  [NineBoxRating.Low]: labels.lowPotential,
  [NineBoxRating.Moderate]: labels.moderatePotential,
  [NineBoxRating.High]: labels.highPotential,
};

const NominationDetailsReview_Fragment = graphql(/* GraphQL */ `
  fragment NominationDetailsReview on TalentNomination {
    talentNominationEvent {
      id
      includeNineBox
    }

    # Nine-box details
    nineBoxPerformance {
      value
    }
    nineBoxLeadershipPotential {
      value
    }

    # Nomination types
    nominateForAdvancement
    nominateForLateralMovement
    nominateForDevelopmentPrograms

    # Advancement details
    advancementReference {
      firstName
      lastName
      workEmail
      department {
        name {
          localized
        }
      }
      classification {
        groupAndLevel
      }
    }
    advancementReferenceFallbackName
    advancementReferenceFallbackWorkEmail
    advancementReferenceFallbackDepartment {
      name {
        localized
      }
    }
    advancementReferenceFallbackClassification {
      groupAndLevel
    }
    advancementClassifications {
      id
      groupAndLevel
    }

    # Lateral movement details
    lateralMovementOptionsOther
    lateralMovementOptions {
      value
      label {
        localized
      }
    }

    # Development program details
    developmentProgramOptionsOther
    communityDevelopmentPrograms(trashed: WITH) {
      id
      developmentProgram {
        id
        name {
          localized
        }
      }
    }
  }
`);

interface NominationDetailsReviewProps {
  detailsQuery?: FragmentType<typeof NominationDetailsReview_Fragment>;
}

const NominationDetailsReview = ({
  detailsQuery,
}: NominationDetailsReviewProps) => {
  const intl = useIntl();
  const talentNomination = getFragment(
    NominationDetailsReview_Fragment,
    detailsQuery,
  );

  const notProvided = intl.formatMessage(commonMessages.notProvided);

  let types: ListItem[] = [];
  if (talentNomination?.nominateForAdvancement) {
    types = [
      {
        key: "nominationForAdvancement",
        name: intl.formatMessage(labels.advancement),
      },
    ];
  }
  if (talentNomination?.nominateForLateralMovement) {
    types = [
      ...types,
      {
        key: "nominationForLateralMovement",
        name: intl.formatMessage(labels.lateralMovement),
      },
    ];
  }
  if (talentNomination?.nominateForDevelopmentPrograms) {
    types = [
      ...types,
      {
        key: "nominationForDevelopmentPrograms",
        name: intl.formatMessage(adminMessages.developmentOpportunities),
      },
    ];
  }

  let referenceName =
    talentNomination?.advancementReferenceFallbackName ?? notProvided;
  if (talentNomination?.advancementReference) {
    referenceName = getFullNameLabel(
      talentNomination.advancementReference.firstName,
      talentNomination.advancementReference.lastName,
      intl,
    );
  }

  const referenceClassification =
    talentNomination?.advancementReference?.classification ??
    talentNomination?.advancementReferenceFallbackClassification;
  const referenceDepartment =
    talentNomination?.advancementReference?.department ??
    talentNomination?.advancementReferenceFallbackDepartment;

  const lateralMoveOptions: ListItem[] = unpackMaybes(
    talentNomination?.lateralMovementOptions,
  ).map((option) => ({
    key: option.value,
    name: localizedString(option.label.localized, { intl, fallback: "" }),
  }));

  const developmentPrograms: ListItem[] = unpackMaybes(
    talentNomination?.communityDevelopmentPrograms,
  ).map((cdp) => ({
    key: cdp.developmentProgram.id,
    name: localizedString(cdp.developmentProgram.name?.localized, {
      intl,
      fallback: "",
    }),
  }));

  const performance = talentNomination?.nineBoxPerformance?.value;
  const leadershipPotential =
    talentNomination?.nineBoxLeadershipPotential?.value;

  return (
    <>
      <ReviewHeading
        link={{
          to: TalentNominationStep.NominationDetails,
          name: intl.formatMessage({
            defaultMessage: "Edit nomination details",
            id: "0r1Pr3",
            description: "Link text to edit a nominations details information",
          }),
        }}
      >
        {intl.formatMessage(messages.nominationDetails)}
      </ReviewHeading>
      <div className="grid grid-cols-2 gap-6">
        {talentNomination?.talentNominationEvent?.includeNineBox && (
          <>
            <FieldDisplay
              className="col-span-2"
              label={intl.formatMessage(labels.nomineePerformance)}
            >
              {performance
                ? intl.formatMessage(performanceLabels[performance])
                : notProvided}
            </FieldDisplay>
            <FieldDisplay
              className="col-span-2"
              label={intl.formatMessage(labels.nomineeLeadershipPotential)}
            >
              {leadershipPotential
                ? intl.formatMessage(
                    leadershipPotentialLabels[leadershipPotential],
                  )
                : notProvided}
            </FieldDisplay>
          </>
        )}
        <FieldDisplay
          className="col-span-2"
          label={intl.formatMessage(labels.nominationOptions)}
        >
          {types.length > 0 ? (
            <Ul unStyled space="md">
              {types.map((t) => (
                <li key={t.key}>
                  <BoolCheckIcon value>{t.name}</BoolCheckIcon>
                </li>
              ))}
            </Ul>
          ) : (
            notProvided
          )}
        </FieldDisplay>
        {talentNomination?.nominateForAdvancement && (
          <>
            <FieldDisplay label={intl.formatMessage(labels.referencesName)}>
              {referenceName}
            </FieldDisplay>
            <FieldDisplay
              label={intl.formatMessage(labels.referencesWorkEmail)}
            >
              {talentNomination.advancementReference?.workEmail ??
                talentNomination.advancementReferenceFallbackWorkEmail ??
                notProvided}
            </FieldDisplay>
            <FieldDisplay
              label={intl.formatMessage({
                defaultMessage: "Reference's classification",
                id: "qbv2v0",
                description:
                  "Label for the advancement reference classification",
              })}
            >
              {referenceClassification?.groupAndLevel ?? notProvided}
            </FieldDisplay>
            <FieldDisplay
              label={intl.formatMessage(labels.referencesDepartment)}
            >
              {localizedString(referenceDepartment?.name?.localized, {
                intl,
                fallback: notProvided,
              })}
            </FieldDisplay>
            <FieldDisplay
              className="col-span-2"
              label={intl.formatMessage(
                labels.recommendedAdvancementClassifications,
              )}
            >
              {talentNomination.advancementClassifications?.length ? (
                <Ul space="md">
                  {talentNomination.advancementClassifications.map((c) => (
                    <li key={c.id}>{c.groupAndLevel}</li>
                  ))}
                </Ul>
              ) : (
                intl.formatMessage(commonMessages.notProvided)
              )}
            </FieldDisplay>
          </>
        )}
        {talentNomination?.nominateForLateralMovement && (
          <>
            {lateralMoveOptions.length > 0 && (
              <FieldDisplay
                className="col-span-2"
                label={intl.formatMessage(labels.lateralMovementOptions)}
              >
                <Ul unStyled space="md">
                  {lateralMoveOptions.map((o) => (
                    <li key={o.key}>
                      <BoolCheckIcon value>{o.name}</BoolCheckIcon>
                    </li>
                  ))}
                </Ul>
              </FieldDisplay>
            )}
            {talentNomination.lateralMovementOptionsOther && (
              <FieldDisplay
                className="col-span-2"
                label={intl.formatMessage(labels.otherLateralMovement)}
              >
                {talentNomination.lateralMovementOptionsOther}
              </FieldDisplay>
            )}
          </>
        )}
        {talentNomination?.nominateForDevelopmentPrograms && (
          <>
            {developmentPrograms.length > 0 && (
              <FieldDisplay
                className="col-span-2"
                label={intl.formatMessage(
                  adminMessages.developmentOpportunitiesRecommended,
                )}
              >
                <Ul unStyled space="md">
                  {developmentPrograms.map((p) => (
                    <li key={p.key}>
                      <BoolCheckIcon value>{p.name}</BoolCheckIcon>
                    </li>
                  ))}
                </Ul>
              </FieldDisplay>
            )}
            {talentNomination.developmentProgramOptionsOther && (
              <FieldDisplay
                className="col-span-2"
                label={intl.formatMessage(labels.otherDevelopmentProgram)}
              >
                {talentNomination.developmentProgramOptionsOther}
              </FieldDisplay>
            )}
          </>
        )}
      </div>
    </>
  );
};

export default NominationDetailsReview;
