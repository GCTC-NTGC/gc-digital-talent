import type { JSX, ReactNode } from "react";
import type { IntlShape } from "react-intl";
import { useIntl } from "react-intl";

import { useFeatureFlags } from "@gc-digital-talent/env";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  PoolAreaOfSelection,
  PoolSelectionLimitation,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import type { Locales } from "@gc-digital-talent/i18n";
import {
  localizedString,
  commonMessages,
  getLocale,
} from "@gc-digital-talent/i18n";
import { Link, Notice } from "@gc-digital-talent/ui";

const pseaUrl: Record<Locales, string> = {
  en: "https://laws-lois.justice.gc.ca/eng/acts/p-33.01/",
  fr: "https://laws-lois.justice.gc.ca/fra/lois/p-33.01/",
} as const;

const PoolAreaOfSelectionNote_Fragment = graphql(/* GraphQL */ `
  fragment AreaOfSelectionNote on Pool {
    classification {
      groupAndLevel
    }
    department {
      name {
        localized
      }
    }
    areaOfSelection {
      value
    }
    selectionLimitations {
      value
    }
  }
`);

const veteransAndArmedForcesLink = (
  locale: Locales,
  chunks: ReactNode,
): JSX.Element => (
  <Link
    external
    href={
      locale === "en"
        ? "https://www.canada.ca/en/public-service-commission/jobs/services/gc-jobs/canadian-armed-forces-members-veterans.html"
        : "https://www.canada.ca/fr/commission-fonction-publique/emplois/services/emplois-gc/anciens-combattants-militaires.html"
    }
  >
    {chunks}
  </Link>
);

const veteransAndArmedForcesStandaloneLink = (
  locale: Locales,
  intl: IntlShape,
): JSX.Element => (
  <p className="mt-3">
    {intl.formatMessage(
      {
        defaultMessage:
          "<link>Eligible veterans and Canadian Armed Forces members</link> may also apply.",
        id: "A2XC6d",
        description:
          "Link to veterans and armed forces members info page, separate sentence",
      },
      {
        link: (chunks: ReactNode) => veteransAndArmedForcesLink(locale, chunks),
      },
    )}
  </p>
);

const deriveAreaOfSelectionMessages = (
  areaOfSelection: PoolAreaOfSelection,
  selectionLimitations: PoolSelectionLimitation[],
  classificationString: string,
  departmentString: string,
  intl: IntlShape,
  jobPosterPolicyCompliance: boolean,
): {
  title: ReactNode;
  body: ReactNode;
  finePrint?: ReactNode;
} | null => {
  const locale = getLocale(intl);
  if (areaOfSelection == PoolAreaOfSelection.Employees) {
    if (
      !jobPosterPolicyCompliance &&
      selectionLimitations?.includes(PoolSelectionLimitation.AtLevelOnly) &&
      selectionLimitations?.includes(
        PoolSelectionLimitation.DepartmentalPreference,
      )
    ) {
      return {
        title: intl.formatMessage(
          {
            defaultMessage:
              "This job opportunity is for internal employees with a classification of {classification} or equivalent with preference given to those at the departments listed*",
            id: "1MJGsD",
            description:
              "Title of a note describing that a pool is only open to employees, at-level, with departmental preference. Has an asterisk for fine print.",
          },
          {
            classification: classificationString,
          },
        ),
        // The body is the same as the message for just at-level. No mention of departmental preference.
        body: (
          <>
            <p>
              {intl.formatMessage(
                {
                  defaultMessage:
                    "This job opportunity is reserved for existing employees of the Government of Canada or persons employed by a Government of Canada agency who are currently classified as {classification} or an organizational equivalent. By applying you are confirming that you are an active employee and that the employee information you provide as a part of your profile is up to date.",
                  id: "nNAF7c",
                  description:
                    "Body of a note describing that a pool is only open to employees at-level",
                },
                { classification: classificationString },
              )}
            </p>
            {veteransAndArmedForcesStandaloneLink(locale, intl)}
          </>
        ),
        // The same message is used for just departmental preference. There is no mention of being at-level.
        finePrint: intl.formatMessage(
          {
            defaultMessage:
              "* Preference will be given to persons employed with the following departments or agencies: {department}.",
            id: "8t1KYs",
            description:
              "Fine print of a note describing that a pool is only open to employees with departmental preference",
          },
          {
            department: departmentString,
          },
        ),
      };
    }

    if (selectionLimitations?.includes(PoolSelectionLimitation.AtLevelOnly)) {
      return {
        title: intl.formatMessage(
          {
            defaultMessage:
              "This job opportunity is for internal employees with a classification of {classification} or equivalent",
            id: "LDVGvh",
            description:
              "Title of a note describing that a pool is only open to employees at-level",
          },
          {
            classification: classificationString,
          },
        ),
        body: (
          <>
            <p>
              {intl.formatMessage(
                {
                  defaultMessage:
                    "This job opportunity is reserved for existing employees of the Government of Canada or persons employed by a Government of Canada agency who are currently classified as {classification} or an organizational equivalent. By applying you are confirming that you are an active employee and that the employee information you provide as a part of your profile is up to date.",
                  id: "nNAF7c",
                  description:
                    "Body of a note describing that a pool is only open to employees at-level",
                },
                {
                  classification: classificationString,
                },
              )}
            </p>
            {veteransAndArmedForcesStandaloneLink(locale, intl)}
          </>
        ),
      };
    }
    if (
      !jobPosterPolicyCompliance &&
      selectionLimitations?.includes(
        PoolSelectionLimitation.DepartmentalPreference,
      )
    ) {
      return {
        title: intl.formatMessage({
          defaultMessage:
            "This job opportunity is for internal employees with preference given to those at the departments listed*",
          id: "3FAEil",
          description:
            "Title of a note describing that a pool is only open to employees with departmental preference. Has an asterisk for fine print.",
        }),
        // The same message is used for employees only. There is no mention of the departmental preference.
        body: (
          <>
            <p>
              {intl.formatMessage({
                defaultMessage:
                  "This job opportunity is reserved for existing employees of the Government of Canada or persons employed by a Government of Canada agency. By applying you are confirming that you are an active employee and that the employee information you provide as a part of your profile is up to date.",
                id: "6rWDB4",
                description:
                  "Body of a note describing that a pool is only open to employees",
              })}
            </p>
            {veteransAndArmedForcesStandaloneLink(locale, intl)}
          </>
        ),
        finePrint: intl.formatMessage(
          {
            defaultMessage:
              "* Preference will be given to persons employed with the following departments or agencies: {department}.",
            id: "8t1KYs",
            description:
              "Fine print of a note describing that a pool is only open to employees with departmental preference",
          },
          {
            department: departmentString,
          },
        ),
      };
    }

    // fall-through for employees only
    return {
      title: intl.formatMessage({
        defaultMessage: "This job opportunity is for internal employees",
        id: "RGl+Dr",
        description:
          "Title of a note describing that a pool is only open to employees",
      }),
      body: (
        <>
          <p>
            {intl.formatMessage({
              defaultMessage:
                "This job opportunity is reserved for existing employees of the Government of Canada or persons employed by a Government of Canada agency. By applying you are confirming that you are an active employee and that the employee information you provide as a part of your profile is up to date.",
              id: "6rWDB4",
              description:
                "Body of a note describing that a pool is only open to employees",
            })}
          </p>
          {veteransAndArmedForcesStandaloneLink(locale, intl)}
        </>
      ),
    };
  }

  if (areaOfSelection == PoolAreaOfSelection.Public) {
    if (
      !jobPosterPolicyCompliance &&
      selectionLimitations?.includes(PoolSelectionLimitation.CanadianCitizens)
    ) {
      return {
        title: intl.formatMessage({
          defaultMessage: "This opportunity is for Canadian citizens only",
          id: "LA+7mQ",
          description:
            "Title of a note describing that a pool is only open to canadian citizens",
        }),
        body: (
          <>
            <p className="mb-3">
              {intl.formatMessage({
                defaultMessage:
                  "This opportunity is reserved for persons with Canadian citizenship*.",
                id: "ZeDdxG",
                description:
                  "Body p1 of a note describing that a pool is only open to canadian citizens",
              })}
            </p>
            <p className="text-sm">
              {intl.formatMessage(
                {
                  defaultMessage:
                    "*This opportunity is with a department or agency that is not subject to the <a><italic>Public Service Employment Act</italic></a>. As a result, the hiring process and terminology might be different from those typically found in the federal public service.",
                  id: "AlhZFb",
                  description:
                    "Body p2 of a note describing that a pool is only open to canadian citizens",
                },
                {
                  a: (chunks: ReactNode) => (
                    <Link href={pseaUrl[locale]} color="black" newTab external>
                      {chunks}
                    </Link>
                  ),
                },
              )}
            </p>
          </>
        ),
      };
    }

    // no fall-through for public
  }

  return null;
};

interface AreaOfSelectionNoticeProps {
  poolQuery: FragmentType<typeof PoolAreaOfSelectionNote_Fragment>;
}

const AreaOfSelectionWell = ({ poolQuery }: AreaOfSelectionNoticeProps) => {
  const intl = useIntl();
  const { jobPosterPolicyCompliance } = useFeatureFlags();
  const pool = getFragment(PoolAreaOfSelectionNote_Fragment, poolQuery);

  const areaOfSelection = pool.areaOfSelection?.value;
  if (!areaOfSelection) {
    return null;
  }

  const selectionLimitations = unpackMaybes(pool.selectionLimitations).map(
    (l) => l.value,
  );

  const classificationString =
    pool.classification?.groupAndLevel ??
    intl.formatMessage(commonMessages.notProvided);

  const departmentString = localizedString(pool.department?.name, {
    fallback: "",
  });
  if (!departmentString) {
    return null;
  }

  const areaOfSelectionMessages = deriveAreaOfSelectionMessages(
    areaOfSelection,
    selectionLimitations,
    classificationString,
    departmentString,
    intl,
    jobPosterPolicyCompliance,
  );
  if (!areaOfSelectionMessages) {
    return null;
  }

  return (
    <Notice.Root className="my-6" color="warning">
      <Notice.Title as="h3">{areaOfSelectionMessages.title}</Notice.Title>
      <Notice.Content>
        {areaOfSelectionMessages.body}
        {areaOfSelectionMessages.finePrint ? (
          <div className="mt-3">{areaOfSelectionMessages.finePrint}</div>
        ) : null}
      </Notice.Content>
    </Notice.Root>
  );
};

export default AreaOfSelectionWell;
