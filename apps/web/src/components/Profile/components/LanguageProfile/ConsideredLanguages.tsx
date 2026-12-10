import type { ReactNode } from "react";
import { useEffect } from "react";
import { useFormContext } from "react-hook-form";
import { useIntl } from "react-intl";

import type { FieldLabels } from "@gc-digital-talent/forms";
import {
  RadioGroup,
  Checkbox,
  localizedEnumToOptions,
} from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import type { Locales } from "@gc-digital-talent/i18n";
import {
  errorMessages,
  getLocale,
  ENUM_SORT_ORDER,
  sortLocalizedEnumOptions,
  narrowEnumType,
} from "@gc-digital-talent/i18n";
import { Link } from "@gc-digital-talent/ui";

import {
  getEstimatedAbilityOptions,
  getExamValidityOptions,
} from "~/utils/languageUtils";

import type { FormValues } from "./types";

const languageEvaluationPageLink = (msg: ReactNode, locale: Locales) => {
  return (
    <Link
      newTab
      external
      href={
        locale === "en"
          ? "https://www.canada.ca/en/public-service-commission/services/second-language-testing-public-service.html"
          : "https://www.canada.ca/fr/commission-fonction-publique/services/evaluation-langue-seconde.html"
      }
    >
      {msg}
    </Link>
  );
};

const selfAssessmentLink = (msg: ReactNode, locale: Locales) => {
  return (
    <Link
      newTab
      external
      href={
        locale === "en"
          ? "https://www.canada.ca/en/public-service-commission/services/second-language-testing-public-service/self-assessment-tests.html"
          : "https://www.canada.ca/fr/commission-fonction-publique/services/evaluation-langue-seconde/tests-autoevaluation.html"
      }
    >
      {msg}
    </Link>
  );
};

export const LanguageProfileOptions_Fragment = graphql(/* GraphQL */ `
  fragment LanguageProfileOptions on Query {
    evaluatedLanguageAbilities: localizedEnumOptions(
      enumName: "EvaluatedLanguageAbility"
    ) {
      ... on LocalizedEvaluatedLanguageAbility {
        value
        label {
          localized
        }
      }
    }
    languages: localizedEnumOptions(enumName: "Language") {
      ... on LocalizedLanguage {
        value
        label {
          localized
        }
      }
    }
  }
`);

interface ConsideredLanguagesProps {
  labels: FieldLabels;
  optionsQuery?: FragmentType<typeof LanguageProfileOptions_Fragment>;
}

const ConsideredLanguages = ({
  labels,
  optionsQuery,
}: ConsideredLanguagesProps) => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const data = getFragment(LanguageProfileOptions_Fragment, optionsQuery);
  const { watch, resetField } = useFormContext<FormValues>();

  // hooks to watch, needed for conditional rendering
  const [consideredLanguages, secondLanguageExamCompleted] = watch([
    "consideredPositionLanguages",
    "secondLanguageExamCompleted",
  ]);

  const evaluatedAbilityItems = localizedEnumToOptions(
    sortLocalizedEnumOptions(
      ENUM_SORT_ORDER.EVALUATED_LANGUAGE_ABILITY,
      narrowEnumType(
        unpackMaybes(data?.evaluatedLanguageAbilities),
        "EvaluatedLanguageAbility",
      ),
    ),
    intl,
  );

  const estimatedAbilityItems = getEstimatedAbilityOptions(intl);

  const isLookingForBilingual = consideredLanguages.includes(
    "lookingForBilingual",
  );

  const hasCompletedSecondLanguageExam = secondLanguageExamCompleted;

  /**
   * Reset un-rendered fields
   */
  useEffect(() => {
    const resetDirtyField = (name: keyof FormValues) => {
      resetField(name, { keepDirty: false });
    };

    const resetEvaluations = () => {
      resetDirtyField("comprehensionLevel");
      resetDirtyField("writtenLevel");
      resetDirtyField("verbalLevel");
    };

    const resetEstimation = () => {
      resetDirtyField("estimatedLanguageAbility");
    };

    const resetFirstOfficialLanguage = () => {
      resetDirtyField("firstOfficialLanguage");
    };

    const resetSecondLanguageExamCompleted = () => {
      resetDirtyField("secondLanguageExamCompleted");
    };

    const resetSecondLanguageExamValidity = () => {
      resetDirtyField("secondLanguageExamValidity");
    };

    // Reset all bilingual fields
    if (!isLookingForBilingual) {
      resetFirstOfficialLanguage();
      resetEstimation();
      resetSecondLanguageExamCompleted();
      resetSecondLanguageExamValidity();
      resetEvaluations();
    }

    // Reset either evaluation or estimation
    if (!hasCompletedSecondLanguageExam) {
      resetSecondLanguageExamValidity();
      resetEvaluations();
    }
  }, [resetField, isLookingForBilingual, hasCompletedSecondLanguageExam]);

  return isLookingForBilingual ? (
    <>
      <RadioGroup
        idPrefix="firstOfficialLanguage"
        legend={labels.firstOfficialLanguage}
        name="firstOfficialLanguage"
        id="firstOfficialLanguage"
        rules={{
          required: intl.formatMessage(errorMessages.required),
        }}
        items={localizedEnumToOptions(
          narrowEnumType(unpackMaybes(data?.languages), "Language"),
          intl,
        )}
      />
      <p>
        {intl.formatMessage({
          defaultMessage:
            "Please select an appropriate second language proficiency level based on the definitions provided.",
          id: "/Bd2Ey",
          description:
            "Text requesting language levels given from bilingual evaluation in language information form",
        })}
      </p>
      <RadioGroup
        idPrefix="estimatedLanguageAbility"
        legend={labels.estimatedLanguageAbility}
        name="estimatedLanguageAbility"
        id="estimatedLanguageAbility"
        rules={{
          required: intl.formatMessage(errorMessages.required),
        }}
        items={estimatedAbilityItems}
        context={intl.formatMessage(
          {
            defaultMessage:
              "<languageEvaluationPageLink>Learn more about choosing a second language proficiency.</languageEvaluationPageLink>",
            id: "Le97Ow",
            description:
              "Context message for estimated language ability in language information form.",
          },
          {
            languageEvaluationPageLink: (chunks: ReactNode) =>
              languageEvaluationPageLink(chunks, locale),
          },
        )}
      />
      <Checkbox
        boundingBox
        boundingBoxLabel={labels.secondLanguageExamCompletedBoundingBoxLabel}
        id="secondLanguageExamCompleted"
        name="secondLanguageExamCompleted"
        label={labels.secondLanguageExamCompletedLabel}
        context={intl.formatMessage(
          {
            defaultMessage:
              "The Public Service Commission’s official evaluation provides you with 3 letter grades that indicate your proficiency in your second language. You can <selfAssessmentLink>learn more about this evaluation on their website.</selfAssessmentLink>",
            id: "J/kDDk",
            description:
              "Context message for exam validity in language information form.",
          },
          {
            selfAssessmentLink: (chunks: ReactNode) =>
              selfAssessmentLink(chunks, locale),
          },
        )}
      />
      {hasCompletedSecondLanguageExam ? (
        <>
          <RadioGroup
            idPrefix="secondLanguageExamValidity"
            legend={labels.secondLanguageExamValidityLabel}
            name="secondLanguageExamValidity"
            id="secondLanguageExamValidity"
            rules={{
              required: intl.formatMessage(errorMessages.required),
            }}
            items={getExamValidityOptions(intl)}
          />
          <p>
            {intl.formatMessage({
              defaultMessage:
                "Please provide your most recent levels obtained from the Public Service Commission.",
              id: "cmVa0p",
              description:
                "Text requesting language levels given from bilingual evaluation in language information form",
            })}
          </p>
          <div className="grid gap-6 sm:grid-cols-3">
            <RadioGroup
              idPrefix="comprehensionLevel"
              legend={labels.comprehensionLevel}
              id="comprehensionLevel"
              name="comprehensionLevel"
              rules={{
                required: intl.formatMessage(errorMessages.required),
              }}
              items={evaluatedAbilityItems}
            />
            <RadioGroup
              idPrefix="writtenLevel"
              legend={labels.writtenLevel}
              id="writtenLevel"
              name="writtenLevel"
              rules={{
                required: intl.formatMessage(errorMessages.required),
              }}
              items={evaluatedAbilityItems}
            />
            <RadioGroup
              idPrefix="verbalLevel"
              legend={labels.verbalLevel}
              id="verbalLevel"
              name="verbalLevel"
              rules={{
                required: intl.formatMessage(errorMessages.required),
              }}
              items={evaluatedAbilityItems}
            />
          </div>
        </>
      ) : null}
    </>
  ) : null;
};

export default ConsideredLanguages;
