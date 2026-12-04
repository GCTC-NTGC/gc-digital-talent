import { useIntl } from "react-intl";

import { Accordion } from "@gc-digital-talent/ui";

interface TypeAccordionProps {
  sectionKey: string;
}

export const TypeAccordion = ({ sectionKey }: TypeAccordionProps) => {
  const intl = useIntl();
  return (
    <Accordion.Item
      value={sectionKey}
      className="border-b border-b-gray-100 px-6 first:border-t first:border-t-gray-100 odd:bg-gray-100/30 dark:border-b-gray-700 dark:first:border-t-gray-700 dark:odd:bg-gray-700/50 dark:even:bg-gray-700/30"
    >
      <div className="py-3">
        <Accordion.Trigger as="h3">
          <span className="font-normal">
            {intl.formatMessage({
              defaultMessage: "Basic profile information",
              id: "kAB20A",
              description: "Title for basic profile information section",
            })}
          </span>
        </Accordion.Trigger>
      </div>
      <Accordion.Content>Contents of awardion</Accordion.Content>
    </Accordion.Item>
  );
};
