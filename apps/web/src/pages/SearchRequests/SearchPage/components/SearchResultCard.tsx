import type { ReactNode } from "react";
import { Fragment } from "react";
import { useFormContext } from "react-hook-form";
import { useIntl } from "react-intl";

import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages } from "@gc-digital-talent/i18n";
import {
  Button,
  Card,
  Link,
  Separator,
  UNICODE_CHAR,
} from "@gc-digital-talent/ui";

import useRoutes from "~/hooks/useRoutes";
import { getShortPoolTitleHtml } from "~/utils/poolUtils";

const testId = (text: ReactNode) => (
  <span data-testid="candidateCount">{text}</span>
);

export const SearchResultCard_PoolFragment = graphql(/* GraphQL */ `
  fragment SearchResultCard_Pool on Pool {
    id
    workStream {
      id
      name {
        localized
      }
    }
    classification {
      groupAndLevel
    }
    name {
      localized
    }
    community {
      id
      name {
        localized
      }
    }
    poolSkills(type: ESSENTIAL) {
      skill {
        id
        name {
          localized
        }
      }
    }
  }
`);

interface SearchResultCardProps {
  candidateCount: number;
  poolQuery: FragmentType<typeof SearchResultCard_PoolFragment>;
}

const SearchResultCard = ({
  candidateCount,
  poolQuery,
}: SearchResultCardProps) => {
  const pool = getFragment(SearchResultCard_PoolFragment, poolQuery);
  const intl = useIntl();
  const { register, setValue } = useFormContext();
  const poolSubmitProps = register("pool");
  const paths = useRoutes();
  const essentialSkills = unpackMaybes(
    unpackMaybes(pool.poolSkills).map((poolSkill) => poolSkill.skill),
  );

  return (
    <Card
      as="article"
      className="rounded-l-none border-l-12 border-l-primary"
      aria-labelledby={`search_pool_${pool.id}`}
    >
      <p className="text-lg font-bold lg:text-xl" id={`search_pool_${pool.id}`}>
        {getShortPoolTitleHtml(intl, {
          workStream: pool.workStream,
          name: pool.name,
          classification: pool.classification,
        })}
      </p>

      <p className="mt-3 mb-6 flex flex-col gap-y-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
        <span>
          {intl.formatMessage(
            {
              defaultMessage:
                "Process run by the {team} for the {workStream} work stream",
              id: "ZL7sNi",
              description: "Team and work stream of pool",
            },
            {
              team: pool?.community
                ? pool.community?.name?.localized
                : intl.formatMessage({
                    defaultMessage: "Digital Community Management Team",
                    id: "S82O61",
                    description: "Default team for pool",
                  }),
              workStream: pool?.workStream
                ? (pool.workStream.name?.localized ??
                  intl.formatMessage(commonMessages.notAvailable))
                : intl.formatMessage(commonMessages.notAvailable),
            },
          )}
          <span aria-hidden className="ml-3 hidden sm:inline">
            {UNICODE_CHAR.BULLET}
          </span>
        </span>
        <span className="font-bold whitespace-nowrap text-primary-600 dark:text-primary-200">
          {intl.formatMessage(
            {
              defaultMessage: `{candidateCount, plural,
                one {<testId>#</testId> approximate match}
                other {<testId>#</testId> approximate matches}
              }`,
              id: "IMGvOV",
              description:
                "Message for total estimated matching candidates in pool",
            },
            {
              testId,
              candidateCount,
            },
          )}
        </span>
      </p>
      <p className="mt-6 mb-1.5">
        {intl.formatMessage({
          defaultMessage:
            "These essential skills were assessed during the process:",
          id: "VN6uCI",
          description:
            "Text showing the essentials skills assessed during the process",
        })}
      </p>
      <p className="flex flex-col gap-x-2 gap-y-1.5 text-sm sm:flex-row sm:flex-wrap">
        {essentialSkills.length > 0
          ? essentialSkills.map((skill, index) => (
              <Fragment key={skill.id}>
                {index !== 0 && (
                  <span aria-hidden className="hidden sm:inline">
                    {UNICODE_CHAR.BULLET}
                  </span>
                )}
                <span
                  key={skill.id}
                  className="text-gray-600 dark:text-gray-200"
                >
                  {skill.name?.localized ??
                    intl.formatMessage(commonMessages.notAvailable)}
                </span>
              </Fragment>
            ))
          : null}
      </p>
      <Separator space="sm" />
      <div className="mt-6 flex flex-wrap items-center justify-start gap-6">
        <Button
          color="primary"
          type="submit"
          mode="inline"
          {...poolSubmitProps}
          onClick={() => {
            setValue("pool", pool.id);
            setValue("communityId", "");
            setValue("count", candidateCount);
          }}
        >
          {intl.formatMessage(
            {
              defaultMessage:
                "Request candidates<hidden> from {poolName}</hidden>",
              id: "MiqbcI",
              description:
                "Button link message on search page that takes user to the request form.",
            },
            {
              poolName:
                pool.name?.localized ??
                intl.formatMessage(commonMessages.notAvailable),
            },
          )}
        </Button>
        <Link
          mode="inline"
          color="primary"
          href={paths.jobPoster(pool.id || "")}
          newTab
        >
          {intl.formatMessage(
            {
              defaultMessage:
                "View job advertisement<hidden> for {processTitle}</hidden>",
              id: "WxviCX",
              description:
                "Link message that shows the job poster for the recruitment process.",
            },
            {
              processTitle:
                pool.name?.localized ??
                intl.formatMessage(commonMessages.notAvailable),
            },
          )}
        </Link>
      </div>
    </Card>
  );
};

export default SearchResultCard;
