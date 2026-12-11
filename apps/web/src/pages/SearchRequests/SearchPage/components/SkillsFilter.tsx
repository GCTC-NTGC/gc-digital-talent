import InformationCircleIcon from "@heroicons/react/24/outline/InformationCircleIcon";
import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { useIntl } from "react-intl";
import { useQuery } from "urql";

import { graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Chip, Chips, Notice } from "@gc-digital-talent/ui";

import type { FormValues } from "~/types/talentRequestForm";

import type { SkillNames } from "./SkillPickerDialog";
import SkillPickerDialog from "./SkillPickerDialog";

const SkillsFilter_Query = graphql(/* GraphQL */ `
  query SkillsFilter($ids: [UUID!]) {
    skills(ids: $ids) {
      id
      name {
        localized
      }
    }
  }
`);

const SkillsFilter = () => {
  const intl = useIntl();
  const { watch, setValue, getValues } = useFormContext<FormValues>();
  const selectedIds = watch("skills") ?? [];
  const [initialIds] = useState<string[]>(() => getValues("skills") ?? []);
  const [savedNames, setSavedNames] = useState<SkillNames>({});

  const [{ data }] = useQuery({
    query: SkillsFilter_Query,
    variables: { ids: initialIds },
    pause: initialIds.length === 0,
  });

  const names: SkillNames = { ...savedNames };
  unpackMaybes(data?.skills).forEach((skill) => {
    names[skill.id] ??=
      skill.name?.localized ?? intl.formatMessage(commonMessages.notAvailable);
  });

  const setSkills = (ids: string[]) => {
    setValue("skills", ids, { shouldDirty: true });
  };

  const handleSave = (ids: string[], newNames: SkillNames) => {
    setSavedNames((prev) => ({ ...prev, ...newNames }));
    setSkills(ids);
  };

  const handleRemove = (id: string) => {
    setSkills(selectedIds.filter((selectedId) => selectedId !== id));
  };

  const selectedWithNames = selectedIds.filter((id) => !!names[id]);

  return (
    <div className="flex flex-col items-start gap-y-6">
      <SkillPickerDialog selectedSkills={selectedIds} onSave={handleSave} />
      {selectedIds.length > 0 ? (
        <Chips>
          {selectedWithNames.map((id) => (
            <Chip key={id} color="primary" onDismiss={() => handleRemove(id)}>
              {names[id]}
            </Chip>
          ))}
        </Chips>
      ) : (
        <Notice.Root className="w-full">
          <Notice.Title icon={InformationCircleIcon}>
            {intl.formatMessage({
              defaultMessage: "You haven't selected any skills yet",
              id: "vvzwsP",
              description:
                "Title for the null state when no skills are selected in the talent search form",
            })}
          </Notice.Title>
          <Notice.Content>
            <p>
              {intl.formatMessage({
                defaultMessage:
                  "Use the “Add or remove skills” button to add skills to this form.",
                id: "Z8KScV",
                description:
                  "Message for the null state when no skills are selected in the talent search form",
              })}
            </p>
          </Notice.Content>
        </Notice.Root>
      )}
    </div>
  );
};

export default SkillsFilter;
