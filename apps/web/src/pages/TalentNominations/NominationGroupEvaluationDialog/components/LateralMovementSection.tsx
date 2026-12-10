import { useEffect } from "react";
import { useFormContext } from "react-hook-form";
import { useIntl } from "react-intl";

import {
  Combobox,
  DateInput,
  localizedEnumToOptions,
  RadioGroup,
  RichTextInput,
} from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  TalentNominationGroupDecision,
  TalentNominationLateralMovementOption,
} from "@gc-digital-talent/graphql";
import {
  notEmpty,
  uniqueItems,
  unpackMaybes,
} from "@gc-digital-talent/helpers";
import {
  commonMessages,
  errorMessages,
  narrowEnumType,
} from "@gc-digital-talent/i18n";
import { Heading, Ul, Notice } from "@gc-digital-talent/ui";

import BoolCheckIcon from "~/components/BoolCheckIcon/BoolCheckIcon";
import FieldDisplay from "~/components/FieldDisplay/FieldDisplay";

import { formMessages as talentNominationGroupMessages } from "../../NominationGroup/messages";
import type { FormValues } from "../form";
import { formMessages } from "../messages";

const NominationGroupEvaluationDialogLateralMovementOptions_Fragment = graphql(
  /* GraphQL */ `
    fragment NominationGroupEvaluationDialogLateralMovementOptions on Query {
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
      classifications {
        id
        groupAndLevel
      }
    }
  `,
);

const NominationGroupEvaluationDialogLateralMovement_Fragment = graphql(
  /* GraphQL */ `
    fragment NominationGroupEvaluationDialogLateralMovement on TalentNominationGroup {
      id
      nominations {
        nominateForLateralMovement
        lateralMovementOptions {
          value
          label {
            localized
          }
        }
        lateralMovementOptionsOther
      }
      lateralMovementClassifications {
        id
        groupAndLevel
      }
      lateralMovementReferralExpiryDate
      nominee {
        classification {
          id
          groupAndLevel
        }
      }
    }
  `,
);

interface LateralMovementSectionProps {
  talentNominationGroupQuery: FragmentType<
    typeof NominationGroupEvaluationDialogLateralMovement_Fragment
  >;
  talentNominationGroupOptionsQuery: FragmentType<
    typeof NominationGroupEvaluationDialogLateralMovementOptions_Fragment
  >;
}

const LateralMovementSection = ({
  talentNominationGroupQuery,
  talentNominationGroupOptionsQuery,
}: LateralMovementSectionProps) => {
  const intl = useIntl();

  const { watch, resetField } = useFormContext<FormValues>();
  const [selectedLateralMovementDecision] = watch(["lateralMovementDecision"]);

  useEffect(() => {
    const resetDirtyField = (
      name: keyof FormValues,
      defaultValue: null | string | boolean | string[],
    ) => {
      resetField(name, { keepDirty: false, defaultValue });
    };

    if (
      selectedLateralMovementDecision !== TalentNominationGroupDecision.Approved
    ) {
      resetDirtyField("lateralMovementApprovedNotes", null);
      resetDirtyField("lateralMovementClassifications", []);
      resetDirtyField("lateralMovementReferralExpiryDate", null);
    }

    if (
      selectedLateralMovementDecision !== TalentNominationGroupDecision.Rejected
    ) {
      resetDirtyField("lateralMovementRejectedNotes", null);
    }
  }, [resetField, selectedLateralMovementDecision]);

  const talentNominationGroup = getFragment(
    NominationGroupEvaluationDialogLateralMovement_Fragment,
    talentNominationGroupQuery,
  );

  const talentNominationGroupOptions = getFragment(
    NominationGroupEvaluationDialogLateralMovementOptions_Fragment,
    talentNominationGroupOptionsQuery,
  );
  const nominations = talentNominationGroup.nominations ?? [];
  const lateralMovementOptionValuesInThisNominationGroup = nominations
    .filter((n) => n.nominateForLateralMovement)
    .flatMap((n) => n.lateralMovementOptions)
    .map((o) => o?.value)
    .filter(notEmpty);
  // I don't actually need a set of options but the sort is handy
  const lateralMovementListItems = localizedEnumToOptions(
    narrowEnumType(
      unpackMaybes(
        talentNominationGroupOptions?.talentNominationLateralMovementOptions,
      ),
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
    value: lateralMovementOptionValuesInThisNominationGroup.includes(
      option.value as TalentNominationLateralMovementOption,
    ),
    label: option.label,
  }));

  const lateralMovementOptionsOthersWithDuplicates = nominations
    .filter((n) => n.nominateForLateralMovement)
    .map((n) => n.lateralMovementOptionsOther)
    .filter(notEmpty);
  const lateralMovementOptionsOthers = uniqueItems(
    lateralMovementOptionsOthersWithDuplicates,
  );
  lateralMovementOptionsOthers.sort((a, b) => a.localeCompare(b));

  return (
    <div className="flex flex-col gap-6">
      <Heading rank="h3" size="h6" className="m-0 font-normal">
        {intl.formatMessage({
          defaultMessage: "Nomination for lateral movement",
          id: "rPUWP5",
          description: "heading for lateral movement nomination section",
        })}
      </Heading>
      <FieldDisplay
        label={intl.formatMessage(
          talentNominationGroupMessages.lateralMovementOptions,
        )}
      >
        <Ul space="md" unStyled>
          {lateralMovementListItems.map((item) => (
            <li key={item.key}>
              <BoolCheckIcon
                value={item.value}
                trueLabel={intl.formatMessage(
                  formMessages.nominationRecommendedTrue,
                )}
                falseLabel={intl.formatMessage(
                  formMessages.nominationRecommendedFalse,
                )}
              >
                {item.label}
              </BoolCheckIcon>
            </li>
          ))}
        </Ul>
      </FieldDisplay>
      {/* only display the OTHER option if it is selected */}
      {lateralMovementOptionValuesInThisNominationGroup.includes(
        TalentNominationLateralMovementOption.Other,
      ) ? (
        <FieldDisplay label={intl.formatMessage(commonMessages.other)}>
          <Ul space="md" unStyled>
            {lateralMovementOptionsOthers.map((item) => (
              <li key={item}>
                <BoolCheckIcon
                  value={true}
                  trueLabel={intl.formatMessage(
                    formMessages.nominationRecommendedTrue,
                  )}
                  falseLabel={intl.formatMessage(
                    formMessages.nominationRecommendedFalse,
                  )}
                >
                  {item}
                </BoolCheckIcon>
              </li>
            ))}
          </Ul>
        </FieldDisplay>
      ) : null}
      <RadioGroup
        idPrefix="lateralMovementDecision"
        name="lateralMovementDecision"
        legend={intl.formatMessage(
          formMessages.lateralMovementNominationDecisionLabel,
        )}
        items={[
          {
            value: TalentNominationGroupDecision.Approved,
            label: intl.formatMessage(
              formMessages.lateralMovementNominationDecisionApproved,
            ),
          },
          {
            value: TalentNominationGroupDecision.Rejected,
            label: intl.formatMessage(
              formMessages.lateralMovementNominationDecisionRejected,
            ),
          },
        ]}
        rules={{
          required: intl.formatMessage(errorMessages.required),
        }}
      />
      {selectedLateralMovementDecision ==
      TalentNominationGroupDecision.Approved ? (
        <>
          <p>
            {intl.formatMessage({
              defaultMessage:
                "Please indicate the classifications for lateral movement this nominee should be referred for. This should include their substantive classification, plus any equivalent classifications that may also be a good fit.",
              id: "i2qByM",
              description: "Lateral movement classifications introduction",
            })}
          </p>
          <FieldDisplay
            label={intl.formatMessage({
              defaultMessage: "Nominee’s substantive classification",
              id: "JB3nXV",
              description: "The substantive classification of the nominee",
            })}
          >
            {talentNominationGroup.nominee?.classification?.groupAndLevel ??
              intl.formatMessage(commonMessages.notFound)}
          </FieldDisplay>
          <Combobox
            id="lateralMovementClassifications"
            name="lateralMovementClassifications"
            isMulti
            label={intl.formatMessage({
              defaultMessage: "Classifications for lateral movement",
              id: "ZHxlL3",
              description: "Label for lateral movement classifications field",
            })}
            options={unpackMaybes(
              talentNominationGroupOptions?.classifications,
            ).map(({ id, groupAndLevel }) => ({
              value: id,
              label:
                groupAndLevel ?? intl.formatMessage(commonMessages.notProvided),
            }))}
            rules={{
              required: intl.formatMessage(errorMessages.required),
            }}
          />
          <DateInput
            id="lateralMovementReferralExpiryDate"
            name="lateralMovementReferralExpiryDate"
            legend={intl.formatMessage({
              defaultMessage: "Lateral movement referral expiry date",
              id: "keX5Nz",
              description:
                "Label for lateral movement referral expiry date field",
            })}
            context={intl.formatMessage({
              defaultMessage:
                "The nominee will be referred for lateral movement for opportunities in the classifications selected above until this date (inclusive).",
              id: "mnOTAG",
              description:
                "Help text for lateral movement referral expiry date field",
            })}
            rules={{
              required: intl.formatMessage(errorMessages.required),
            }}
          />
          <RichTextInput
            id="lateralMovementApprovedNotes"
            name="lateralMovementApprovedNotes"
            label={intl.formatMessage(formMessages.approvalNotes)}
          />
        </>
      ) : null}
      {selectedLateralMovementDecision ==
      TalentNominationGroupDecision.Rejected ? (
        <RichTextInput
          id="lateralMovementRejectedNotes"
          name="lateralMovementRejectedNotes"
          label={intl.formatMessage(formMessages.rejectionNotes)}
          rules={{
            required: intl.formatMessage(errorMessages.required),
          }}
        />
      ) : null}
      {selectedLateralMovementDecision == null ? (
        <Notice.Root className="text-center">
          <Notice.Content>
            {intl.formatMessage(formMessages.decisionNullState)}
          </Notice.Content>
        </Notice.Root>
      ) : null}
    </div>
  );
};

export default LateralMovementSection;
