import {
  getFragment,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { Accordion, wrapParens } from "@gc-digital-talent/ui";

import type { ExperienceType } from "~/types/experience";

import GroupedExperiencePreviewList from "../ExperienceListCard/GroupedExperiencePreviewList";

export const ExperienceTypeAccordion_Fragment = graphql(/* GraphQL */ `
  fragment ExperienceTypeAccordion on Experience {
    ...GroupedExperiencePreviewList
  }
`);

interface TypeAccordionProps {
  sectionKey: ExperienceType;
  title: string;
  experiencesQuery: FragmentType<typeof ExperienceTypeAccordion_Fragment>[];
}

export const TypeAccordion = ({
  sectionKey,
  title,
  experiencesQuery,
}: TypeAccordionProps) => {
  const experiences = getFragment(
    ExperienceTypeAccordion_Fragment,
    experiencesQuery,
  );

  if (experiences.length <= 0) {
    return null;
  }

  return (
    <Accordion.Item
      value={sectionKey}
      className="border-b border-b-gray-100 px-6 first:border-t first:border-t-gray-100 odd:bg-gray-100/30 dark:border-b-gray-700 dark:first:border-t-gray-700 dark:odd:bg-gray-700/50 dark:even:bg-gray-700/30"
    >
      <div className="py-3">
        <Accordion.Trigger as="h3">
          <span className="font-normal">
            {title}
            <span className="ml-1">{wrapParens(experiences.length)}</span>
          </span>
        </Accordion.Trigger>
      </div>
      <Accordion.Content>
        <GroupedExperiencePreviewList
          experiencesQuery={experiences}
          showEdit={false}
        />
      </Accordion.Content>
    </Accordion.Item>
  );
};
