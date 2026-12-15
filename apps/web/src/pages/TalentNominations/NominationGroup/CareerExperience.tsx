import NewspaperIcon from "@heroicons/react/24/outline/NewspaperIcon";
import type { ComponentProps } from "react";
import { useIntl } from "react-intl";
import { useQuery } from "urql";

import { graphql } from "@gc-digital-talent/graphql";
import { notEmpty } from "@gc-digital-talent/helpers";
import { Card, Pending, ThrowNotFound } from "@gc-digital-talent/ui";

import ExperienceAccordionDisplay from "~/components/ExperienceAccordionDisplay/ExperienceAccordionDisplay";
import RequireAuth from "~/components/RequireAuth/RequireAuth";
import permissionConstants from "~/constants/permissionConstants";
import useRequiredParams from "~/hooks/useRequiredParams";

import CurrentPositionExperiences from "./components/CurrentPositionExperiences";
import ErrorNotice from "./components/ErrorNotice";
import type { RouteParams } from "./types";

// we have to run a separate query for the nominee since the event only has basic details and we want to hold this until we know we have consent to query
const NomineeExperiences_Query = graphql(/* GraphQL */ `
  query NomineeExperiences($nomineeId: UUID!) {
    user(id: $nomineeId) {
      ...CurrentPositionExperiences
      ...FullCareerExperiencesUser
      experiences {
        ...ExperienceAccordionDisplay
      }
    }
  }
`);

interface TalentNominationGroupCareerExperienceProps {
  nomineeId: string;
  contentHiddenReason?: null | ComponentProps<typeof ErrorNotice>["reason"];
}

const TalentNominationGroupCareerExperience = ({
  nomineeId,
  contentHiddenReason,
}: TalentNominationGroupCareerExperienceProps) => {
  const intl = useIntl();
  const contentIsVisible = !contentHiddenReason;
  const [{ data: nomineeData, fetching, error }] = useQuery({
    query: NomineeExperiences_Query,
    variables: { nomineeId },
    pause: !contentIsVisible,
  });

  return (
    <Pending fetching={fetching} error={error}>
      <Card space="lg" className="mb-6">
        <CurrentPositionExperiences
          query={nomineeData?.user}
          contentHiddenReason={contentHiddenReason}
        />
      </Card>
      <ExperienceAccordionDisplay
        headingProps={{
          rank: "h2",
          icon: NewspaperIcon,
          color: "warning",
        }}
        heading={intl.formatMessage({
          defaultMessage: "Full career",
          id: "+mG20j",
          description: "Heading for career experience",
        })}
        description={intl.formatMessage({
          defaultMessage:
            "This section allows you to browse the nominee’s full career experience. By default, experience is organized by type, however you can choose to see how much experience the nominee has in a particular work stream or type of department using the options provided.",
          id: "pp9KRf",
          description: "Description for the career page full career section",
        })}
        experiencesQuery={
          nomineeData?.user?.experiences?.filter(notEmpty) ?? []
        }
        errorComponent={
          contentHiddenReason ? (
            <ErrorNotice reason={contentHiddenReason} />
          ) : null
        }
      />
    </Pending>
  );
};

const TalentNominationGroupCareerExperience_Query = graphql(/* GraphQL */ `
  query TalentNominationGroupCareerExperience($talentNominationGroupId: UUID!) {
    talentNominationGroup(id: $talentNominationGroupId) {
      consentToShareProfile
      nominee {
        id
        isVerifiedGovEmployee
      }
    }
  }
`);

const TalentNominationGroupCareerExperiencePage = () => {
  const { talentNominationGroupId } = useRequiredParams<RouteParams>(
    "talentNominationGroupId",
  );
  const [{ data, fetching, error }] = useQuery({
    query: TalentNominationGroupCareerExperience_Query,
    variables: { talentNominationGroupId },
  });

  const nomineeId = data?.talentNominationGroup?.nominee?.id;

  let contentHiddenReason: ComponentProps<
    typeof TalentNominationGroupCareerExperience
  >["contentHiddenReason"] = null;
  if (!data?.talentNominationGroup?.consentToShareProfile) {
    contentHiddenReason = "not-shared-with-community";
  }
  if (!data?.talentNominationGroup?.nominee?.isVerifiedGovEmployee) {
    contentHiddenReason = "not-verified-gov-employee";
  }

  return (
    <Pending fetching={fetching} error={error}>
      {data?.talentNominationGroup && nomineeId ? (
        <TalentNominationGroupCareerExperience
          nomineeId={nomineeId}
          contentHiddenReason={contentHiddenReason}
        />
      ) : (
        <ThrowNotFound />
      )}
    </Pending>
  );
};

export const Component = () => (
  <RequireAuth roles={permissionConstants.viewCommunityTalentNominations}>
    <TalentNominationGroupCareerExperiencePage />
  </RequireAuth>
);

Component.displayName = "TalentNominationGroupCareerExperiencePage";

export default Component;
