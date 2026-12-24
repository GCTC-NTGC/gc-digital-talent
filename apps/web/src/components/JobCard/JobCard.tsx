import BuildingOfficeIcon from "@heroicons/react/24/outline/BuildingOfficeIcon";
import ChatBubbleLeftRightIcon from "@heroicons/react/24/outline/ChatBubbleLeftRightIcon";
import CurrencyDollarIcon from "@heroicons/react/24/outline/CurrencyDollarIcon";
import MapPinIcon from "@heroicons/react/24/outline/MapPinIcon";
import { differenceInDays } from "date-fns/differenceInDays";
import { isPast } from "date-fns/isPast";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { tv } from "tailwind-variants";

import {
  DATE_FORMAT_LOCALIZED,
  DATE_FORMAT_STRING,
  TZ_VANCOUVER,
  formatDate,
  parseDateTimeUtc,
} from "@gc-digital-talent/date-helpers";
import { useFeatureFlags } from "@gc-digital-talent/env";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  PoolLanguage,
  PoolAreaOfSelection,
  SelectionScope,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages, getLocale } from "@gc-digital-talent/i18n";
import type { HeadingRank } from "@gc-digital-talent/ui";
import {
  Card,
  Heading,
  Link,
  IconLabel,
  UNICODE_CHAR,
} from "@gc-digital-talent/ui";

import useRoutes from "~/hooks/useRoutes";
import { useStableDate } from "~/hooks/useStableDate";
import { getSalaryRange } from "~/utils/classification";
import {
  getShortPoolTitleHtml,
  getShortPoolTitleLabel,
} from "~/utils/poolUtils";

import AreaOfSelectionFlag from "./AreaOfSelectionRibbon";
import { getWorkLocation } from "./utils";

const postedOnDate = tv({
  base: "flex items-center gap-3 text-gray-600 dark:text-gray-200",
});

export const JobCard_Fragment = graphql(/* GraphQL */ `
  fragment JobCard on Pool {
    id
    department {
      name {
        localized
      }
    }
    workStream {
      id
      name {
        localized
      }
    }
    closingDate
    name {
      localized
    }
    classification {
      id
      groupAndLevel
      minSalary
      maxSalary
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
        category {
          value
          label {
            localized
          }
        }
        key
        name {
          localized
        }
      }
    }
    areaOfSelection {
      value
    }
    selectionLimitations {
      value
    }
    selectionScope {
      value
    }
    atLevel
    isRemote
    location {
      localized
    }
    ...JobCardWorkLocation
    language {
      value
      label {
        localized
      }
    }
    publishedAt
    applicantsCount
  }
`);

const PostedOnDate = ({
  publishedAt,
  applicantsCount,
  className,
}: {
  publishedAt?: string | null;
  applicantsCount?: number | null;
  className?: string;
}) => {
  const intl = useIntl();
  const notAvailable = intl.formatMessage(commonMessages.notAvailable);
  return (
    <div className={postedOnDate({ class: className })}>
      <p className="whitespace-nowrap">
        {intl.formatMessage(
          {
            defaultMessage: "Posted on {publishedDate}",
            id: "9lg3QJ",
            description: "Text displaying the date a job was posted",
          },
          {
            publishedDate: publishedAt
              ? formatDate({
                  date: parseDateTimeUtc(publishedAt),
                  formatString: DATE_FORMAT_STRING,
                  intl,
                })
              : notAvailable,
          },
        )}
      </p>
      <span
        className="hidden text-gray-500 @sm:inline-block dark:text-gray-200"
        aria-hidden
      >
        {UNICODE_CHAR.BULLET}
      </span>
      <p className="whitespace-nowrap">
        {intl.formatMessage(
          {
            defaultMessage: "{applicantsCount} applications",
            id: "RC8Q0J",
            description: "Text displaying number of applications for a job",
          },
          { applicantsCount: applicantsCount },
        )}
      </p>
    </div>
  );
};

const closeDate = tv({
  base: "font-bold",
  variants: {
    deadlineNear: {
      true: "text-error-600 dark:text-error-100",
    },
  },
});

// When the jobPosterPolicyCompliance flag is on, a pool's eligibility comes
// from `selectionScope`; otherwise it uses the legacy `areaOfSelection` field.
// This maps the new field onto the old enum so the ribbon logic stays the same.
const selectionScopeToAreaOfSelection = (
  selectionScope?: SelectionScope | null,
): PoolAreaOfSelection | null => {
  switch (selectionScope) {
    case SelectionScope.External:
      return PoolAreaOfSelection.Public;
    case SelectionScope.Internal:
      return PoolAreaOfSelection.Employees;
    default:
      return null;
  }
};

interface JobCardProps {
  poolQuery: FragmentType<typeof JobCard_Fragment>;
  headingRank?: HeadingRank;
}

const JobCard = ({ poolQuery, headingRank = "h3" }: JobCardProps) => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const paths = useRoutes();
  const pool = getFragment(JobCard_Fragment, poolQuery);
  const now = useStableDate();
  const { jobPosterPolicyCompliance } = useFeatureFlags();

  const areaOfSelection = pool.selectionScope?.value
    ? selectionScopeToAreaOfSelection(pool.selectionScope?.value)
    : pool.areaOfSelection?.value;

  const department = pool.department?.name.localized;
  const deprecatedLocation = pool.isRemote
    ? intl.formatMessage(commonMessages.remote)
    : pool.location?.localized;
  const location = jobPosterPolicyCompliance
    ? getWorkLocation(intl, pool)
    : deprecatedLocation;
  const salaryRange = getSalaryRange(locale, pool.classification);
  const languageRequirement = pool.language?.value;
  const localizedLanguageLabel = pool.language?.label.localized;

  const bilingual = intl.formatMessage({
    defaultMessage: "Bilingual",
    id: "AFPD79",
    description: "Label for bilingual",
  });

  const languageLabel = new Map<PoolLanguage | undefined, ReactNode>([
    [
      PoolLanguage.BilingualAdvanced,
      <>
        <span>{bilingual}</span>{" "}
        <span className="text-gray-500 dark:text-gray-200">
          {intl.formatMessage({
            defaultMessage: "(C B C)",
            id: "8m4Fvb",
            description: "Second part of bilingual advanced pool language",
          })}
        </span>
      </>,
    ],
    [
      PoolLanguage.BilingualIntermediate,
      <>
        <span>{bilingual}</span>{" "}
        <span className="text-gray-500 dark:text-gray-200">
          {intl.formatMessage({
            defaultMessage: "(B B B)",
            id: "ZI0wBf",
            description: "Second part of bilingual intermediate pool language",
          })}
        </span>
      </>,
    ],
    [PoolLanguage.VariousBilingual, localizedLanguageLabel],
    [PoolLanguage.English, localizedLanguageLabel],
    [PoolLanguage.French, localizedLanguageLabel],
    [PoolLanguage.Various, localizedLanguageLabel],
  ]);

  const notAvailable = intl.formatMessage(commonMessages.notAvailable);

  const deadlineUtc = pool.closingDate && parseDateTimeUtc(pool.closingDate);
  const deadlineIn = deadlineUtc ? differenceInDays(deadlineUtc, now) : null;
  const deadlineNear = Boolean(
    deadlineIn !== null && deadlineIn <= 3 && deadlineIn >= 0,
  );
  const poolIsClosed = deadlineUtc ? isPast(deadlineUtc) : false;
  const deadline = deadlineUtc
    ? formatDate({
        date: deadlineUtc,
        formatString: DATE_FORMAT_LOCALIZED,
        intl,
        timeZone: TZ_VANCOUVER,
      })
    : notAvailable;

  return (
    <Card className="@container relative mt-1.5 pb-10">
      <div className="mr-6 mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        {areaOfSelection && (
          <div className="-ml-8 flex flex-1 flex-wrap gap-y-1.5 pl-6">
            <AreaOfSelectionFlag
              areaOfSelection={areaOfSelection}
              selectionLimitations={unpackMaybes(pool.selectionLimitations).map(
                (l) => l.value,
              )}
              atLevel={pool.atLevel ?? false}
            />
          </div>
        )}
        <div className="ml-auto hidden shrink-0 @min-[40rem]:block">
          <PostedOnDate
            publishedAt={pool.publishedAt}
            applicantsCount={pool.applicantsCount}
          />
        </div>
      </div>
      <div className="relative mx-4">
        <Heading
          rank={headingRank}
          size="h5"
          className="mt-0 mb-5 pl-0 font-bold dark:text-gray-100"
        >
          {getShortPoolTitleHtml(intl, {
            workStream: pool.workStream,
            name: pool.name,
            classification: pool.classification,
          })}
        </Heading>
        <div className="flex flex-col items-start justify-between gap-4 @min-[40rem]:flex-row @min-[40rem]:items-center">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 font-normal text-gray-700 dark:text-gray-100">
              <IconLabel label={department} icon={BuildingOfficeIcon} />
              <IconLabel label={location} icon={MapPinIcon} />
              <IconLabel
                label={
                  salaryRange ?? intl.formatMessage(commonMessages.notAvailable)
                }
                icon={CurrencyDollarIcon}
              />
              <IconLabel
                label={languageLabel.get(languageRequirement)}
                icon={ChatBubbleLeftRightIcon}
              />
            </div>
            <p className={closeDate({ deadlineNear })}>
              {poolIsClosed
                ? intl.formatMessage(
                    {
                      defaultMessage: "Applications closed on {closingDate}",
                      id: "D8mu6E",
                      description:
                        "Message informing user applications won't be accepted after closing date",
                    },
                    {
                      closingDate: deadline,
                    },
                  )
                : intl.formatMessage(
                    {
                      defaultMessage: "Apply on or before {closingDate}",
                      id: "LjYzkS",
                      description:
                        "Message to apply to the pool before deadline",
                    },
                    {
                      closingDate: deadline,
                    },
                  )}
            </p>
          </div>
          <Link
            className="shrink-0 justify-self-end after:absolute after:inset-0 after:content-[''] @min-[40rem]:self-end"
            color="primary"
            mode="solid"
            href={paths.jobPoster(pool.id)}
          >
            {poolIsClosed ? (
              <>
                <span aria-hidden="true">
                  {intl.formatMessage({
                    id: "rZ9ljW",
                    defaultMessage: "View job ad",
                    description: "Label on link to closed job ad",
                  })}
                </span>
                <span className="sr-only">
                  {intl.formatMessage(
                    {
                      id: "D0Yslc",
                      defaultMessage: "View job ad {name}",
                      description: "Message on link that say to apply to a job",
                    },
                    { name: getShortPoolTitleLabel(intl, pool) },
                  )}
                </span>
              </>
            ) : (
              <>
                <span aria-hidden="true">
                  {intl.formatMessage({
                    id: "OjI368",
                    defaultMessage: "Apply now",
                    description: "Label on link to apply to a job",
                  })}
                </span>
                <span className="sr-only">
                  {intl.formatMessage(
                    {
                      id: "5s1vaA",
                      defaultMessage: "Apply to ({name})",
                      description: "Message on link that say to apply to a job",
                    },
                    { name: getShortPoolTitleLabel(intl, pool) },
                  )}
                </span>
              </>
            )}
          </Link>
          <div className="@min-[40rem]:hidden">
            <PostedOnDate
              publishedAt={pool.publishedAt}
              applicantsCount={pool.applicantsCount}
              className="flex-col items-start @sm:flex-row @sm:items-center"
            />
          </div>
        </div>
      </div>
    </Card>
  );
};

export default JobCard;
