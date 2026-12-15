import UserCircleIcon from "@heroicons/react/24/outline/UserCircleIcon";
import { useCallback, useEffect } from "react";
import { useFormContext } from "react-hook-form";
import { useIntl } from "react-intl";

import { isPastDateTime } from "@gc-digital-talent/date-helpers";
import {
  Input,
  localizedEnumToOptions,
  RadioGroup,
} from "@gc-digital-talent/forms";
import type {
  FragmentType,
  TalentNominationUserReview,
} from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  TalentNominationNomineeRelationshipToNominator,
  TalentNominationStep,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { errorMessages, narrowEnumType } from "@gc-digital-talent/i18n";

import EmployeeSearchInput from "~/components/EmployeeSearchInput/EmployeeSearchInput";
import { fragmentToEmployee } from "~/components/EmployeeSearchInput/utils";

import messages from "../messages";
import type { BaseFormValues } from "../types";
import useCurrentStep from "../useCurrentStep";
import { sortOrder as userReviewOptionsSortOrder } from "../userReview";
import EmployeeSearchWell from "./EmployeeSearchWell";
import SubHeading from "./SubHeading";
import type { SubmitDataTransformer } from "./UpdateForm";
import UpdateForm from "./UpdateForm";

interface FormValues extends BaseFormValues {
  nominee: string;
  nomineeReview: TalentNominationUserReview;
  nomineeRelationshipToNominator: TalentNominationNomineeRelationshipToNominator;
  nomineeRelationshipToNominatorOther?: string | null;
}

const NomineeFieldOptions_Fragment = graphql(/* GraphQL */ `
  fragment NomineeFieldOptions on Query {
    nomineeReviewOptions: localizedEnumOptions(
      enumName: "TalentNominationUserReview"
    ) {
      ... on LocalizedTalentNominationUserReview {
        value
        label {
          localized
        }
      }
    }

    relationshipToNominatorOptions: localizedEnumOptions(
      enumName: "TalentNominationNomineeRelationshipToNominator"
    ) {
      ... on LocalizedTalentNominationNomineeRelationshipToNominator {
        value
        label {
          localized
        }
      }
    }
  }
`);

type NomineeOptionsFragmentType = FragmentType<
  typeof NomineeFieldOptions_Fragment
>;

interface NomineeFieldsProps {
  optionsQuery?: NomineeOptionsFragmentType;
}

const NomineeFields = ({ optionsQuery }: NomineeFieldsProps) => {
  const intl = useIntl();
  const { watch, resetField: baseReset } = useFormContext<FormValues>();
  const [nominee, relationship] = watch([
    "nominee",
    "nomineeRelationshipToNominator",
  ]);

  const resetField = useCallback(
    (name: keyof FormValues) =>
      baseReset(name, { defaultValue: null, keepDirty: false }),
    [baseReset],
  );

  useEffect(() => {
    if (relationship !== TalentNominationNomineeRelationshipToNominator.Other) {
      resetField("nomineeRelationshipToNominatorOther");
    }
  }, [relationship, resetField]);

  if (!nominee) return null;

  const options = getFragment(NomineeFieldOptions_Fragment, optionsQuery);

  return (
    <>
      <EmployeeSearchWell />
      <RadioGroup
        idPrefix="nomineeReview"
        id="nomineeReview"
        name="nomineeReview"
        trackUnsaved={false}
        legend={intl.formatMessage({
          defaultMessage: "Review incorrect or out of date information",
          id: "dDdsk2",
          description: "Label for review of nominee information",
        })}
        rules={{ required: intl.formatMessage(errorMessages.required) }}
        items={localizedEnumToOptions(
          narrowEnumType(
            unpackMaybes(options?.nomineeReviewOptions),
            "TalentNominationUserReview",
          ),
          intl,
          userReviewOptionsSortOrder,
        )}
      />
      <RadioGroup
        idPrefix="nomineeRelationshipToNominator"
        id="nomineeRelationshipToNominator"
        name="nomineeRelationshipToNominator"
        trackUnsaved={false}
        legend={intl.formatMessage({
          defaultMessage: "Nominee's relationship to nominator",
          id: "aYyceB",
          description:
            "Label for the nominee's relation to the person nominating them",
        })}
        rules={{ required: intl.formatMessage(errorMessages.required) }}
        items={localizedEnumToOptions(
          narrowEnumType(
            unpackMaybes(options?.relationshipToNominatorOptions),
            "TalentNominationNomineeRelationshipToNominator",
          ),
          intl,
          [
            TalentNominationNomineeRelationshipToNominator.CurrentEmployee,
            TalentNominationNomineeRelationshipToNominator.FormerEmployee,
            TalentNominationNomineeRelationshipToNominator.AnotherWorkEmployee,
            TalentNominationNomineeRelationshipToNominator.Mentee,
            TalentNominationNomineeRelationshipToNominator.Other,
          ],
        )}
      />
      {relationship ===
        TalentNominationNomineeRelationshipToNominator.Other && (
        <Input
          type="text"
          name="nomineeRelationshipToNominatorOther"
          id="nomineeRelationshipToNominatorOther"
          trackUnsaved={false}
          label={intl.formatMessage({
            defaultMessage: "Other relationship",
            id: "vIzha1",
            description:
              "Label for the text input for an other relationship not listed",
          })}
          rules={{ required: intl.formatMessage(errorMessages.required) }}
        />
      )}
    </>
  );
};

const NominateTalentNominee_Fragment = graphql(/* GraphQL */ `
  fragment NominateTalentNominee on TalentNomination {
    id
    nominee {
      id
      ...EmployeeSearchResult
    }
    nomineeReview {
      value
    }
    nomineeRelationshipToNominator {
      value
    }
    nomineeRelationshipToNominatorOther
    talentNominationEvent {
      id
      closeDate
    }
  }
`);

const transformSubmitData: SubmitDataTransformer<FormValues> = (values) => {
  return {
    id: values.id,
    nominee: { connect: values.nominee },
    nomineeReview: values.nomineeReview,
    nomineeRelationshipToNominator: values.nomineeRelationshipToNominator,
    nomineeRelationshipToNominatorOther:
      values.nomineeRelationshipToNominatorOther ?? null,
  };
};

interface NomineeProps extends NomineeFieldsProps {
  nomineeQuery: FragmentType<typeof NominateTalentNominee_Fragment>;
}

const Nominee = ({ nomineeQuery, optionsQuery }: NomineeProps) => {
  const intl = useIntl();
  const { current } = useCurrentStep();
  const talentNomination = getFragment(
    NominateTalentNominee_Fragment,
    nomineeQuery,
  );

  if (current !== TalentNominationStep.NomineeInformation) {
    return null;
  }

  const closeDate = talentNomination?.talentNominationEvent?.closeDate;
  const isPastEvent = isPastDateTime(closeDate);

  return (
    <UpdateForm<FormValues>
      submitDataTransformer={transformSubmitData}
      defaultValues={{
        id: talentNomination.id,
        nominee: talentNomination.nominee?.id,
        nomineeReview: talentNomination.nomineeReview?.value,
        nomineeRelationshipToNominator:
          talentNomination.nomineeRelationshipToNominator?.value,
        nomineeRelationshipToNominatorOther:
          talentNomination.nomineeRelationshipToNominatorOther ?? "",
      }}
      isPastEvent={isPastEvent}
    >
      <SubHeading rank="h2" icon={UserCircleIcon}>
        {intl.formatMessage(messages.nomineeInfo)}
      </SubHeading>
      <p className="my-6">
        {intl.formatMessage({
          defaultMessage:
            "Now let’s collect some information about the nominee. We'll start by checking if they have a GC Digital Talent account using their work email.",
          id: "sOEIhS",
          description: "Subtitle for nomination nominee step",
        })}
      </p>
      <div className="flex flex-col gap-6">
        <EmployeeSearchInput
          id="nominee"
          name="nominee"
          label={intl.formatMessage({
            defaultMessage: "Search nominee's work email",
            id: "Ax4fN+",
            description: "Label for search nominee input field on a nomination",
          })}
          rules={{ required: intl.formatMessage(errorMessages.required) }}
          employeeOption={fragmentToEmployee(talentNomination.nominee)}
          searchMessageCase="base"
          errorMessages={{
            NO_PROFILE: {
              body: intl.formatMessage({
                defaultMessage:
                  "It appears that this work email address isn't linked to a profile. We require nominees to have a GC Digital Talent account in order to be nominated. Please contact the nominee and ask them to create a profile before continuing.",
                id: "/eyJbp",
                description:
                  "Body of the error message when the profile of a nominee cannot be found",
              }),
            },
          }}
        />
        <NomineeFields optionsQuery={optionsQuery} />
      </div>
    </UpdateForm>
  );
};

export default Nominee;
