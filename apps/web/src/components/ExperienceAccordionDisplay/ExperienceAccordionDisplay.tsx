import { useState } from "react";
import { useIntl } from "react-intl";

import {
  Accordion,
  Button,
  Card,
  CardSeparator,
  Heading,
  type HeadingProps,
} from "@gc-digital-talent/ui";

import ExperienceListSortSelector, {
  type SortValue,
} from "../ExperienceListCard/ExperienceListSortSelector";
import { SECTION_KEY } from "./types";
import { TypeAccordion } from "./TypeAccordion";

interface ExperienceAccordionDisplayProps {
  headingProps: HeadingProps;
  heading: string;
  description: string;
}

const ExperienceAccordionDisplay = ({
  headingProps,
  heading,
  description,
}: ExperienceAccordionDisplayProps) => {
  const intl = useIntl();
  const [sortBy, setSortBy] = useState<SortValue>("type");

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
        <Heading className="mt-0 font-normal" {...headingProps}>
          {heading}
        </Heading>
        {sortBy === "type" && (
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
      <ExperienceListSortSelector sortBy={sortBy} setSortBy={setSortBy} />
      {sortBy === "type" ? (
        // display accordions
        <Accordion.Root
          type="multiple"
          mode="simple"
          size="md"
          value={openSections}
          onValueChange={setOpenSections}
          className="-m-6 mt-6"
        >
          <TypeAccordion sectionKey={SECTION_KEY.WORK} />
          <TypeAccordion sectionKey={SECTION_KEY.EDUCATION} />
          <TypeAccordion sectionKey={SECTION_KEY.COMMUNITY} />
          <TypeAccordion sectionKey={SECTION_KEY.PERSONAL} />
          <TypeAccordion sectionKey={SECTION_KEY.AWARD} />
        </Accordion.Root>
      ) : (
        // display timeline
        <>
          <CardSeparator space="sm" />
          timeline stuff
        </>
      )}
    </Card>
  );
};

export default ExperienceAccordionDisplay;
