import ClipboardDocumentListIcon from "@heroicons/react/20/solid/ClipboardDocumentListIcon";
import LockClosedIcon from "@heroicons/react/20/solid/LockClosedIcon";
import RocketLaunchIcon from "@heroicons/react/20/solid/RocketLaunchIcon";
import ClipboardDocumentIcon from "@heroicons/react/24/outline/ClipboardDocumentIcon";
import Cog8ToothIcon from "@heroicons/react/24/outline/Cog8ToothIcon";
import UserGroupIcon from "@heroicons/react/24/outline/UserGroupIcon";
import type { ReactNode } from "react";
import type { IntlShape, MessageDescriptor } from "react-intl";

import type { AuthRoleAssignment, RoleName } from "@gc-digital-talent/auth";
import {
  PROCESS_ACTIVITY_LOG_ROLES,
  ROLE_NAME,
  useAuthorization,
} from "@gc-digital-talent/auth";
import type { LocalizedString } from "@gc-digital-talent/graphql";
import { PoolStatus } from "@gc-digital-talent/graphql";
import {
  nodeToString,
  notEmpty,
  unpackMaybes,
} from "@gc-digital-talent/helpers";
import type { GenericLocalizedEnum } from "@gc-digital-talent/i18n";
import {
  localizedString,
  commonMessages,
  navigationMessages,
} from "@gc-digital-talent/i18n";
import type { ChipProps, IconType } from "@gc-digital-talent/ui";
import { Link, UNICODE_CHAR } from "@gc-digital-talent/ui";

import useRoutes from "~/hooks/useRoutes";
import messages from "~/messages/adminMessages";
import poolMessages from "~/messages/poolMessages";
import processMessages from "~/messages/processMessages";
import type { PageNavInfo } from "~/types/pages";
import type { PageNavKeys, PoolCompleteness } from "~/types/pool";

import { wrapAbbr } from "./nameUtils";
import { checkRole } from "./teamUtils";

/**
 * Determine if the advertisement can be
 * viewed based on user roles and status
 *
 * @param roleAssignments
 * @param status
 * @returns boolean
 */
export const isAdvertisementVisible = (
  roleAssignments: (AuthRoleAssignment | null)[],
  status?: PoolStatus | null,
) => {
  if (status !== PoolStatus.Draft) {
    return true;
  }
  const allowedRoles: RoleName[] = [
    ROLE_NAME.PlatformAdmin,
    ROLE_NAME.ProcessOperator,
    ROLE_NAME.CommunityRecruiter,
    ROLE_NAME.CommunityAdmin,
    ROLE_NAME.DepartmentAdmin,
    ROLE_NAME.DepartmentHRAdvisor,
  ];
  return (
    roleAssignments.filter(notEmpty).some((assignment) => {
      return (
        assignment.role?.name &&
        allowedRoles.includes(assignment.role.name as RoleName)
      );
    }) ?? false
  );
};

export function isExecPool(group?: string | null): boolean {
  return group === "EX";
}

interface formatClassificationStringProps {
  group: string;
  level: number;
}

export const formatClassificationAriaString = ({
  group,
  level,
}: formatClassificationStringProps): string => {
  const tokens = [...Array.from(group), level.toString()];
  return tokens.join(" ");
};
export interface PoolTitleClassification {
  groupAndLevel?: string | null;
}

export interface PoolTitleWorkStream {
  name?: LocalizedString | null;
}

interface formattedPoolPosterTitleProps {
  title: string | null | undefined;
  classification: PoolTitleClassification | null | undefined;
  workStream?: PoolTitleWorkStream | null;
  short?: boolean;
  intl: IntlShape;
}

export const formattedPoolPosterTitle = ({
  title,
  classification,
  workStream,
  short,
  intl,
}: formattedPoolPosterTitleProps): {
  html: ReactNode;
  label: string;
} => {
  const streamString = localizedString(workStream?.name, { fallback: "" });
  const groupAndLevel = classification?.groupAndLevel ?? "";

  const genericTitle = short
    ? `${groupAndLevel.trim()}${intl.formatMessage(
        commonMessages.dividingColon,
      )}`
    : `${groupAndLevel} ${streamString}`.trim();
  const hasGroupAndLevel = groupAndLevel.length > 0;

  return {
    html: short ? (
      <>
        {hasGroupAndLevel ? (
          <>
            {wrapAbbr(groupAndLevel, intl)}
            {intl.formatMessage(commonMessages.dividingColon)}
          </>
        ) : null}
        {title ?? ""}
      </>
    ) : (
      <>
        {title ?? ""} <span>{UNICODE_CHAR.LEFT_PAREN}</span>
        {wrapAbbr(groupAndLevel, intl)}
        {streamString && ` ${streamString}`}
        <span>{UNICODE_CHAR.RIGHT_PAREN}</span>
      </>
    ),
    label: short
      ? `${hasGroupAndLevel ? genericTitle : ""}${title ?? ""}`.trim()
      : `${title ?? ""} ${genericTitle ? `(${genericTitle})` : ""}`.trim(),
  };
};

interface PoolTitleOptions {
  defaultTitle?: ReactNode;
  short?: boolean;
}

interface PartialPool {
  name?: LocalizedString | null;
  workStream?: PoolTitleWorkStream | null;
}
interface PartialPoolWithClassification extends PartialPool {
  classification?: PoolTitleClassification | null;
}

type PoolTitle = PartialPoolWithClassification | null;

export const poolTitle = (
  intl: IntlShape,
  pool: PoolTitle,
  options?: PoolTitleOptions,
): { html: ReactNode; label: string } => {
  const fallbackTitle =
    options?.defaultTitle ??
    intl.formatMessage({
      id: "D91nGW",
      defaultMessage: "Job title not found.",
      description:
        "Message shown to user when pool name or classification are not found.",
    });

  if (pool === null || pool === undefined)
    return {
      html: fallbackTitle,
      label: nodeToString(fallbackTitle),
    };

  const specificTitle = localizedString(pool?.name, { intl });

  const formattedTitle = formattedPoolPosterTitle({
    title: specificTitle,
    classification: pool?.classification,
    workStream: pool?.workStream,
    short: options?.short,
    intl,
  });

  return {
    html: formattedTitle.html ?? fallbackTitle,
    label: formattedTitle.label ?? fallbackTitle,
  };
};

export const getFullPoolTitleLabel = (
  intl: IntlShape,
  pool: PoolTitle,
  options?: { defaultTitle?: string },
): string => poolTitle(intl, pool, options).label;

export const getShortPoolTitleHtml = (
  intl: IntlShape,
  pool: PoolTitle,
  options?: { defaultTitle?: string },
): ReactNode =>
  poolTitle(intl, pool, {
    ...options,
    short: true,
  }).html;

export const getShortPoolTitleLabel = (
  intl: IntlShape,
  pool: PoolTitle,
  options?: { defaultTitle?: string },
): string =>
  poolTitle(intl, pool, {
    ...options,
    short: true,
  }).label;

interface AdminPoolPagesPool extends PartialPoolWithClassification {
  id: string;
}

export const useAdminPoolPages = (
  intl: IntlShape,
  pool: AdminPoolPagesPool,
) => {
  const paths = useRoutes();
  const { userAuthInfo } = useAuthorization();
  const poolName = getFullPoolTitleLabel(intl, {
    workStream: pool.workStream,
    name: pool.name,
    classification: pool.classification,
  });

  const pages = new Map<PageNavKeys, PageNavInfo>([
    [
      "view",
      {
        icon: ClipboardDocumentIcon,
        title: intl.formatMessage({
          defaultMessage: "Process information",
          id: "R5sGKY",
          description: "Title for the pool info page",
        }),
        link: {
          url: paths.poolView(pool.id),
        },
      },
    ],
    [
      "edit",
      {
        icon: Cog8ToothIcon,
        title: intl.formatMessage({
          defaultMessage: "Advertisement information",
          id: "yM04jy",
          description: "Title for advertisement information of a process",
        }),
        subtitle: intl.formatMessage({
          defaultMessage:
            "Define the information and requirements for this recruitment process.",
          id: "Kyf9At",
          description: "Description of a process' advertisement",
        }),
        link: {
          url: paths.poolUpdate(pool.id),
        },
        crumbs: [
          {
            url: paths.home(),
            label: intl.formatMessage(navigationMessages.home),
          },
          {
            url: paths.poolTable(),
            label: intl.formatMessage({
              defaultMessage: "Processes",
              id: "aAIZbC",
              description: "Link to the Pools page in the nav menu.",
            }),
          },
          {
            url: paths.poolView(pool.id),
            label: poolName,
          },
          {
            url: paths.poolUpdate(pool.id),
            label: intl.formatMessage({
              defaultMessage: "Advertisement information",
              id: "yM04jy",
              description: "Title for advertisement information of a process",
            }),
          },
        ],
      },
    ],
    [
      "plan",
      {
        title: intl.formatMessage(messages.assessmentPlan),
        subtitle: intl.formatMessage({
          defaultMessage:
            "Select, organize and define the assessments used to evaluate each skill in the advertisement.",
          id: "2ZjclP",
          description: "Subtitle for the assessment plan builder",
        }),
        link: {
          url: paths.assessmentPlanBuilder(pool.id),
        },
        crumbs: [
          {
            url: paths.home(),
            label: intl.formatMessage(navigationMessages.home),
          },
          {
            url: paths.poolTable(),
            label: intl.formatMessage({
              defaultMessage: "Processes",
              id: "aAIZbC",
              description: "Link to the Pools page in the nav menu.",
            }),
          },
          {
            url: paths.poolView(pool.id),
            label: poolName,
          },
          {
            url: paths.assessmentPlanBuilder(pool.id),
            label: intl.formatMessage(messages.assessmentPlan),
          },
        ],
      },
    ],
    [
      "candidates",
      {
        icon: UserGroupIcon,
        title: intl.formatMessage({
          defaultMessage: "Candidates",
          id: "YFEaeG",
          description: "Title for candidates tab for a process",
        }),
        link: {
          url: paths.poolCandidateTable(pool.id),
        },
      },
    ],
    [
      "manage-access",
      {
        title: intl.formatMessage({
          defaultMessage: "Manage access",
          id: "J0i4xY",
          description: "Title for members page",
        }),
        link: {
          url: paths.poolManageAccess(pool.id),
        },
      },
    ],
  ]);

  if (
    checkRole(
      PROCESS_ACTIVITY_LOG_ROLES,
      unpackMaybes(userAuthInfo?.roleAssignments),
    )
  ) {
    pages.set("activity", {
      title: intl.formatMessage({
        defaultMessage: "Activity",
        id: "ymjsGj",
        description: "Title for activity log page",
      }),
      link: {
        url: paths.poolActivity(pool.id),
      },
    });
  }

  return pages;
};

interface PoolAdvertisementStatus {
  publishedAt?: string | null;
  isComplete?: boolean | null;
}

export const getAdvertisementStatus = (
  pool?: PoolAdvertisementStatus,
): PoolCompleteness => {
  if (!pool) return "incomplete";

  if (pool.publishedAt) return "submitted";

  return pool.isComplete ? "complete" : "incomplete";
};

interface StatusBadge {
  color: ChipProps["color"];
  label?: MessageDescriptor | string;
  icon?: IconType;
}

const defaultCompleteness: StatusBadge = {
  color: "error",
  label: poolMessages.incomplete,
};

const poolCompletenessMap = new Map<PoolCompleteness, StatusBadge>([
  [
    "complete",
    {
      color: "success",
      label: poolMessages.complete,
    },
  ],
  ["incomplete", defaultCompleteness],
  [
    "submitted",
    {
      color: "gray",
      label: poolMessages.submitted,
    },
  ],
]);

export const getPoolCompletenessBadge = (completeness: PoolCompleteness) => {
  const badgeInfo = poolCompletenessMap.get(completeness);

  return badgeInfo ?? defaultCompleteness;
};

export const getProcessStatusBadge = (
  status: GenericLocalizedEnum<PoolStatus> | null | undefined,
  intl: IntlShape,
): StatusBadge => {
  const statusBadge: StatusBadge = {
    color: "gray",
    label: localizedString(status?.label, { intl }),
    icon: LockClosedIcon,
  };

  if (status?.value === PoolStatus.Draft) {
    return {
      ...statusBadge,
      color: "warning",
      icon: ClipboardDocumentListIcon,
    };
  }

  if (status?.value === PoolStatus.Published) {
    return {
      label: intl.formatMessage(poolMessages.open),
      color: "secondary",
      icon: RocketLaunchIcon,
    };
  }

  return statusBadge;
};

export const contactEmailTag = (email?: string | null) => {
  return email ? (
    <Link external href={`mailto:${email}`}>
      {email}
    </Link>
  ) : (
    <>{email}</>
  );
};

export function getLocationName(
  city?: string | null,
  provinceTerritory?: string | null,
): string | null {
  if (city && provinceTerritory) {
    return `${city}, ${provinceTerritory}`;
  }

  if (city) {
    return city;
  }

  if (provinceTerritory) {
    return provinceTerritory;
  }

  return null;
}

interface FormatEmploymentLengthArgs {
  years?: number | null;
  months?: number | null;
  intl: IntlShape;
}

export function formatEmploymentLength({
  intl,
  years,
  months,
}: FormatEmploymentLengthArgs): string {
  return !!years || !!months
    ? [
        years != null
          ? `${intl.formatNumber(years)} ${intl.formatMessage(
              processMessages.yearsLabel,
            )}`
          : null,
        months != null
          ? `${intl.formatNumber(
              months,
            )} ${intl.formatMessage(processMessages.monthsLabel)}`
          : null,
      ]
        .filter(Boolean)
        .join(", ")
    : intl.formatMessage(commonMessages.notAvailable);
}
