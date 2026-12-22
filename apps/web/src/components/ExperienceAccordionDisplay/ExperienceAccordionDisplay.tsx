import { useState, type ReactNode } from "react";
import { useIntl } from "react-intl";

import {
  getFragment,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import {
  Accordion,
  Button,
  Card,
  CardSeparator,
  Heading,
  Notice,
  type HeadingProps,
} from "@gc-digital-talent/ui";

import experienceMessages from "~/messages/experienceMessages";
import {
  isAwardExperience,
  isCommunityExperience,
  isEducationExperience,
  isPersonalExperience,
  isWorkExperience,
} from "~/utils/experienceUtils";

import ExperienceListSortSelector, {
  type SortValue,
} from "../ExperienceListCard/ExperienceListSortSelector";
import GroupedExperiencePreviewList from "../ExperienceListCard/GroupedExperiencePreviewList";
import { TypeAccordion } from "./TypeAccordion";
import { SECTION_KEY } from "./types";

export const ExperienceAccordionDisplay_Fragment = graphql(/* GraphQL */ `
  fragment ExperienceAccordionDisplay on Experience {
    ...ExperienceTypeAccordion
    ...GroupedExperiencePreviewList
  }
`);

interface ExperienceAccordionDisplayProps {
  headingProps: HeadingProps;
  heading: string;
  description: string;
  experiencesQuery: FragmentType<typeof ExperienceAccordionDisplay_Fragment>[];
  errorComponent?: ReactNode;
}

const ExperienceAccordionDisplay = ({
  headingProps,
  heading,
  description,
  experiencesQuery,
  errorComponent,
}: ExperienceAccordionDisplayProps) => {
  const intl = useIntl();
  const [sortBy, setSortBy] = useState<SortValue>("type");

  const experiences = getFragment(
    ExperienceAccordionDisplay_Fragment,
    experiencesQuery,
  );

  const [openSections, setOpenSections] = useState<string[]>([]);
  const hasOpenSections = openSections.length > 0;

  const toggleSections = () => {
    setOpenSections((currentOpen) => {
      return currentOpen.length > 0 ? [] : Object.values(SECTION_KEY);
    });
  };

  return (
    <Card>
      <div className="mt-0 mb-6 flex flex-col items-center justify-between gap-y-6 sm:flex-row sm:gap-x-3 sm:gap-y-0">
        <Heading className="my-0 font-normal" {...headingProps}>
          {heading}
        </Heading>
        {sortBy === "type" && experiences.length > 0 && !errorComponent && (
          <Button mode="inline" color="primary" onClick={toggleSections}>
            {hasOpenSections
              ? intl.formatMessage({
                  defaultMessage:
                    "Collapse all <hidden>experience type</hidden>sections",
                  id: "Iioy1F",
                  description:
                    "Button text to close all experience type accordions",
                })
              : intl.formatMessage({
                  defaultMessage:
                    "Expand all <hidden>experience type</hidden>sections",
                  id: "x6AW/b",
                  description:
                    "Button text to open all experience type accordions",
                })}
          </Button>
        )}
      </div>
      <p>{description}</p>
      {!errorComponent ? (
        <>
          <ExperienceListSortSelector sortBy={sortBy} setSortBy={setSortBy} />
          {experiences.length > 0 ? (
            sortBy === "type" ? (
              <Accordion.Root
                type="multiple"
                mode="simple"
                size="md"
                value={openSections}
                onValueChange={setOpenSections}
                className="-m-6 mt-6"
              >
                <TypeAccordion
                  sectionKey={SECTION_KEY.WORK}
                  title={intl.formatMessage(experienceMessages.work)}
                  experiencesQuery={experiences.filter(isWorkExperience)}
                />
                <TypeAccordion
                  sectionKey={SECTION_KEY.EDUCATION}
                  title={intl.formatMessage(experienceMessages.education)}
                  experiencesQuery={experiences.filter(isEducationExperience)}
                />
                <TypeAccordion
                  sectionKey={SECTION_KEY.COMMUNITY}
                  title={intl.formatMessage(experienceMessages.community)}
                  experiencesQuery={experiences.filter(isCommunityExperience)}
                />
                <TypeAccordion
                  sectionKey={SECTION_KEY.PERSONAL}
                  title={intl.formatMessage(experienceMessages.personal)}
                  experiencesQuery={experiences.filter(isPersonalExperience)}
                />
                <TypeAccordion
                  sectionKey={SECTION_KEY.AWARD}
                  title={intl.formatMessage(experienceMessages.award)}
                  experiencesQuery={experiences.filter(isAwardExperience)}
                />
              </Accordion.Root>
            ) : (
              <>
                <CardSeparator space="sm" />
                <GroupedExperiencePreviewList
                  experiencesQuery={experiences}
                  showEdit={false}
                />
              </>
            )
          ) : (
            <Notice.Root>
              <Notice.Content>
                <p className="text-center">
                  {intl.formatMessage({
                    defaultMessage: "The user has not added any experiences.",
                    id: "3q3mNy",
                    description:
                      "Notice text when the viewed user has no experiences",
                  })}
                </p>
              </Notice.Content>
            </Notice.Root>
          )}
        </>
      ) : (
        <div className="pt-6">{errorComponent}</div>
      )}
    </Card>
  );
};

export default ExperienceAccordionDisplay;
