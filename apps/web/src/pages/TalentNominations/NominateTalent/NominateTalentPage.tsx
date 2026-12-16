import { useEffect } from "react";
import { defineMessage, useIntl } from "react-intl";
import { useLocation, useSearchParams, type Location } from "react-router";
import { useQuery } from "urql";

import { ROLE_NAME } from "@gc-digital-talent/auth";
import { isPastDateTime } from "@gc-digital-talent/date-helpers";
import { graphql, TalentNominationStep } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { localizedString, navigationMessages } from "@gc-digital-talent/i18n";
import {
  Container,
  Pending,
  TableOfContents,
  ThrowNotFound,
} from "@gc-digital-talent/ui";

import Hero from "~/components/Hero";
import RequireAuth from "~/components/RequireAuth/RequireAuth";
import SEO from "~/components/SEO/SEO";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRequiredParams from "~/hooks/useRequiredParams";
import useRoutes from "~/hooks/useRoutes";

import Details from "./components/Details";
import Instructions from "./components/Instructions";
import Navigation from "./components/Navigation";
import Nominator from "./components/Nominator";
import Nominee from "./components/Nominee";
import Rationale from "./components/Rationale";
import ReviewAndSubmit from "./components/ReviewAndSubmit";
import Success from "./components/Success";
import type { RouteParams } from "./types";
import useCurrentStep, { stepOrder } from "./useCurrentStep";
import useMutations from "./useMutations";

const tryGetCurrentStep = (
  isSubmitted: boolean,
  current?: TalentNominationStep | null,
  submittedSteps?: TalentNominationStep[] | null,
): TalentNominationStep | null => {
  if (isSubmitted || current) return null;

  let lastSubmittedStep: number | undefined;
  for (const step of stepOrder) {
    if (!submittedSteps?.includes(step)) {
      break;
    }

    // Add one to go to last non-submitted step
    lastSubmittedStep = stepOrder.indexOf(step) + 1;
  }

  if (!lastSubmittedStep) return TalentNominationStep.Instructions;

  if (lastSubmittedStep >= stepOrder.length) {
    lastSubmittedStep = stepOrder.length - 1;
  }

  return stepOrder[lastSubmittedStep];
};

const NominateTalent_Query = graphql(/* GraphQL */ `
  query NominateTalent($id: UUID!) {
    talentNomination(id: $id) {
      id
      submittedAt
      submittedSteps
      talentNominationEvent {
        name {
          localized
        }
        includeDevelopmentOpportunities
        closeDate
      }

      ...NominateTalentNavigation
      ...NominateTalentNominator
      ...NominateTalentNominee
      ...NominateTalentDetails
      ...NominateTalentRationale
      ...NominateTalentReviewAndSubmit
      ...NominateTalentSuccess
      ...NominateTalentInstructions
    }

    ...NomineeFieldOptions
    ...NominatorFieldOptions
    ...DetailsFieldsOptions
    # klc = Leadership - Executive behaviours
    skills(families: ["klc"]) {
      ...NominateTalentSkill
    }
  }
`);

const subtitleWithDevelopmentOpportunities = defineMessage({
  defaultMessage:
    "Nominate talent for advancement, lateral movement, or development opportunities.",
  id: "OoPiFu",
  description: "Subtitle for the form to nominate talent",
});

const subtitleWithoutDevelopmentOpportunities = defineMessage({
  defaultMessage: "Nominate talent for advancement or lateral movement.",
  id: "sVCUyO",
  description:
    "Subtitle for the form to nominate talent without development opportunities",
});

type TLocation = Location<{ submitting?: boolean }>;

const NominateTalentPage = () => {
  const intl = useIntl();
  const { id } = useRequiredParams<RouteParams>("id");
  const { current } = useCurrentStep();
  const location: TLocation = useLocation() as TLocation;
  const [, setSearchParams] = useSearchParams();
  const paths = useRoutes();
  const [{ data, fetching, error }] = useQuery({
    query: NominateTalent_Query,
    variables: { id },
  });

  const isSubmitted = !!data?.talentNomination?.submittedAt;

  const [submitFetching, { submit }, submitted] = useMutations({
    forceProtectedEndpoint: isPastDateTime(
      data?.talentNomination?.talentNominationEvent?.closeDate,
    ),
  });

  // NOTE: If step is not set and nomination is not submitted, send them to the instructions page
  useEffect(() => {
    if (!fetching) {
      const targetStep = tryGetCurrentStep(
        isSubmitted,
        current,
        data?.talentNomination?.submittedSteps,
      );
      if (targetStep && !location.state?.submitting) {
        setSearchParams(
          (params) => {
            params.set("step", targetStep);
            return params;
          },
          { replace: true },
        );
      } else if (isSubmitted) {
        // Prevent navigating to steps after submission
        setSearchParams(
          (params) => {
            params.delete("step");
            return params;
          },
          { replace: true },
        );
      }
    }
  }, [
    isSubmitted,
    fetching,
    current,
    location.state,
    data?.talentNomination?.submittedSteps,
    setSearchParams,
  ]);

  const crumbs = useBreadcrumbs({
    crumbs: [
      {
        label: intl.formatMessage(navigationMessages.applicantDashboard),
        url: paths.applicantDashboard(),
      },
      {
        label: intl.formatMessage(navigationMessages.talentManagementEvents),
        url: paths.talentManagementEvents(),
      },
      {
        label: intl.formatMessage({
          defaultMessage: "Nominate talent",
          id: "3IwZ47",
          description: "Link text for the form to nominate talent",
        }),
        url: paths.talentNomination(id),
      },
    ],
  });

  const pageTitle = intl.formatMessage(
    {
      defaultMessage: "Nominate talent for {eventName}",
      id: "yKRyJw",
      description: "Page title for the form to nominate talent",
    },
    {
      eventName: localizedString(
        data?.talentNomination?.talentNominationEvent.name.localized,
        { intl, fallback: "" },
      ),
    },
  );

  const formattedSubtitle = data?.talentNomination?.talentNominationEvent
    .includeDevelopmentOpportunities
    ? intl.formatMessage(subtitleWithDevelopmentOpportunities)
    : intl.formatMessage(subtitleWithoutDevelopmentOpportunities);

  return (
    <Pending fetching={fetching} error={error}>
      {data?.talentNomination ? (
        <>
          <SEO title={pageTitle} description={formattedSubtitle} />
          <Hero
            title={pageTitle}
            subtitle={formattedSubtitle}
            crumbs={crumbs}
          />
          <Container className="my-18">
            <TableOfContents.Wrapper>
              <TableOfContents.Sidebar>
                <Navigation navigationQuery={data.talentNomination} />
              </TableOfContents.Sidebar>
              <TableOfContents.Content>
                <Instructions instructionsQuery={data.talentNomination} />
                <Nominator
                  nominatorQuery={data.talentNomination}
                  optionsQuery={data}
                />
                <Nominee
                  nomineeQuery={data.talentNomination}
                  optionsQuery={data}
                />
                <Details
                  detailsQuery={data.talentNomination}
                  optionsQuery={data}
                />
                <Rationale
                  rationaleQuery={data.talentNomination}
                  skillsQuery={unpackMaybes(data?.skills)}
                />
                <ReviewAndSubmit
                  reviewAndSubmitQuery={data.talentNomination}
                  submit={submit}
                  fetching={submitFetching}
                />
                <Success
                  successQuery={data.talentNomination}
                  submitted={submitted}
                />
              </TableOfContents.Content>
            </TableOfContents.Wrapper>
          </Container>
        </>
      ) : (
        <ThrowNotFound />
      )}
    </Pending>
  );
};

export const Component = () => (
  <RequireAuth roles={[ROLE_NAME.BaseUser]}>
    <NominateTalentPage />
  </RequireAuth>
);

Component.displayName = "NominateTalentLayout";

export default Component;
