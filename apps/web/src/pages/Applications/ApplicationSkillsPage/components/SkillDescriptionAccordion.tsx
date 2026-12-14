import { useIntl } from "react-intl";

import type { LocalizedString } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Accordion } from "@gc-digital-talent/ui";

interface AccordionSkill {
  id: string;
  name: LocalizedString;
  description?: LocalizedString | null;
}

interface SkillDescriptionAccordionProps {
  skills: AccordionSkill[];
}

const SkillDescriptionAccordion = ({
  skills,
}: SkillDescriptionAccordionProps) => {
  const intl = useIntl();

  if (!skills.length) {
    return null;
  }

  return (
    <Accordion.Root mode="card" type="single" size="sm" collapsible>
      {skills.map((skill) => (
        <Accordion.Item key={skill.id} value={skill.id}>
          <Accordion.Trigger as="h4">
            {skill.name?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </Accordion.Trigger>
          <Accordion.Content>
            <p>
              {skill.description?.localized ??
                intl.formatMessage(commonMessages.notAvailable)}
            </p>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
};

export default SkillDescriptionAccordion;
