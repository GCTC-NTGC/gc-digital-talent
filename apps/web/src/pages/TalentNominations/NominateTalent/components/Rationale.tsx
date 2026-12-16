import ChatBubbleBottomCenterTextIcon from "@heroicons/react/24/outline/ChatBubbleBottomCenterTextIcon";
import { useId } from "react";
import { defineMessage, useIntl } from "react-intl";

import { isPastDateTime } from "@gc-digital-talent/date-helpers";
import { Combobox, TextArea } from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  TalentNominationStep,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  errorMessages,
  getLocale,
} from "@gc-digital-talent/i18n";

import { FRENCH_WORDS_PER_ENGLISH_WORD } from "~/constants/talentSearchConstants";

import labels from "../labels";
import messages from "../messages";
import type { BaseFormValues } from "../types";
import useCurrentStep from "../useCurrentStep";
import SubHeading from "./SubHeading";
import type { SubmitDataTransformer } from "./UpdateForm";
import UpdateForm from "./UpdateForm";

interface FormValues extends BaseFormValues {
  nominationRationale?: string | null;
  skills?: string[];
  additionalComments?: string | null;
}

const NominateTalentSkills_Fragment = graphql(/* GraphQL */ `
  fragment NominateTalentSkill on Skill {
    id
    name {
      localized
    }
  }
`);

const NominateTalentRationale_Fragment = graphql(/* GraphQL */ `
  fragment NominateTalentRationale on TalentNomination {
    id
    skills {
      id
    }
    nominationRationale
    additionalComments
    talentNominationEvent {
      id
      includeLeadershipCompetencies
      closeDate
    }
  }
`);

const leadershipSkillsRangeError = defineMessage({
  defaultMessage: "Please select exactly 3 leadership competencies",
  id: "FSvySJ",
  description:
    "Error message when the incorrect number of leadership competencies is selected",
});

const transformSubmitData: SubmitDataTransformer<FormValues> = (values) => {
  return {
    id: values.id,
    nominationRationale: values.nominationRationale ?? null,
    skills: { sync: values.skills ?? [] },
    additionalComments: values.additionalComments ?? null,
  };
};

interface RationaleProps {
  rationaleQuery: FragmentType<typeof NominateTalentRationale_Fragment>;
  skillsQuery?: FragmentType<typeof NominateTalentSkills_Fragment>[];
}

const Rationale = ({ rationaleQuery, skillsQuery }: RationaleProps) => {
  const descriptionId = useId();
  const intl = useIntl();
  const locale = getLocale(intl);
  const wordLimitMultiplier =
    locale === "fr" ? FRENCH_WORDS_PER_ENGLISH_WORD : 1;
  const { current } = useCurrentStep();
  const talentNomination = getFragment(
    NominateTalentRationale_Fragment,
    rationaleQuery,
  );
  const skills = getFragment(NominateTalentSkills_Fragment, skillsQuery);

  if (current !== TalentNominationStep.Rationale) {
    return null;
  }

  const closeDate = talentNomination?.talentNominationEvent?.closeDate;
  const isPastEvent = isPastDateTime(closeDate);

  return (
    <UpdateForm<FormValues>
      submitDataTransformer={transformSubmitData}
      defaultValues={{
        id: talentNomination.id,
        nominationRationale: talentNomination?.nominationRationale ?? "",
        additionalComments: talentNomination?.additionalComments ?? "",
        skills: unpackMaybes(
          talentNomination?.skills?.flatMap((skill) => skill?.id),
        ),
      }}
      isPastEvent={isPastEvent}
    >
      <SubHeading rank="h2" icon={ChatBubbleBottomCenterTextIcon}>
        {intl.formatMessage(messages.rationale)}
      </SubHeading>
      <p className="my-6">
        {intl.formatMessage({
          defaultMessage:
            "The final step in the nomination process is to explain why this candidate is being nominated.",
          id: "I7F7E1",
          description: "Description for nomination rationale step",
        })}
      </p>
      <div className="flex flex-col gap-6">
        <TextArea
          id="nominationRationale"
          name="nominationRationale"
          wordLimit={1000 * wordLimitMultiplier}
          rules={{ required: intl.formatMessage(errorMessages.required) }}
          label={intl.formatMessage(labels.nominationRationale)}
        />
        {talentNomination?.talentNominationEvent
          .includeLeadershipCompetencies && (
          <>
            <p className="mt-6" id={descriptionId}>
              {intl.formatMessage({
                defaultMessage:
                  "Please provide the top 3 key leadership competencies demonstrated by the nominee.",
                id: "fL9Qgn",
                description:
                  "Description for nomination rationale step with leadership competencies",
              })}
            </p>
            <Combobox
              isMulti
              id="skills"
              name="skills"
              rules={{
                required: intl.formatMessage(errorMessages.required),
                max: {
                  value: 3,
                  message: intl.formatMessage(leadershipSkillsRangeError),
                },
                min: {
                  value: 3,
                  message: intl.formatMessage(leadershipSkillsRangeError),
                },
              }}
              label={intl.formatMessage(labels.leadershipCompetencies)}
              aria-describedby={descriptionId}
              options={unpackMaybes(skills).map((skill) => ({
                value: skill.id,
                label: localizedString(skill.name.localized, {
                  intl,
                  fallback: intl.formatMessage(commonMessages.notFound),
                }),
              }))}
            />
          </>
        )}
        <TextArea
          id="additionalComments"
          name="additionalComments"
          wordLimit={500 * wordLimitMultiplier}
          label={intl.formatMessage(labels.additionalComments)}
        />
      </div>
    </UpdateForm>
  );
};

export default Rationale;
