import { useId, useEffect } from "react";
import type { RegisterOptions } from "react-hook-form";
import { useFormContext } from "react-hook-form";
import { useIntl } from "react-intl";

import { Combobox, Select } from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { normalizeString } from "@gc-digital-talent/helpers";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";

import skillBrowserMessages from "./messages";
import type { FormValues } from "./types";
import {
  INPUT_NAME,
  getFamilyOptions,
  getFilteredFamilies,
  getFilteredSkills,
} from "./utils";

export const SkillBrowser_Fragment = graphql(/* GraphQL */ `
  fragment SkillBrowser on Skill {
    id
    name {
      localized
    }
    families {
      id
      name {
        localized
      }
    }
  }
`);

interface SkillBrowserProps {
  query: FragmentType<typeof SkillBrowser_Fragment>[];
  name: string;
  isMulti?: boolean;
  rules?: RegisterOptions;
}

const SkillBrowser = ({
  query,
  name,
  rules,
  isMulti = true,
}: SkillBrowserProps) => {
  const intl = useIntl();
  const skills = getFragment(SkillBrowser_Fragment, query);
  const id = useId();
  const inputNames = {
    category: `${id}-${INPUT_NAME.CATEGORY}`,
    family: `${id}-${INPUT_NAME.FAMILY}`,
  };
  const { watch, resetField, setValue } = useFormContext<{
    [inputNames.family]: FormValues["family"];
    [name]: FormValues["skill"];
  }>();
  const [family, skillValue] = watch([inputNames.family, name]);

  const filteredFamilies = getFilteredFamilies({ skills: [...skills] }).sort(
    (familyA, familyB) => {
      const a = normalizeString(
        localizedString(familyA.name?.localized, { intl, fallback: "" }),
      );
      const b = normalizeString(
        localizedString(familyB.name?.localized, { intl, fallback: "" }),
      );

      if (a === b) return 0;

      return a > b ? 1 : -1;
    },
  );

  const filteredSkills = getFilteredSkills({
    skills: [...skills],
    family,
  }).sort((skillA, skillB) => {
    const a = normalizeString(
      localizedString(skillA.name?.localized, { intl, fallback: "" }),
    );
    const b = normalizeString(
      localizedString(skillB.name?.localized, { intl, fallback: "" }),
    );

    if (a === b) return 0;

    return a > b ? 1 : -1;
  });

  useEffect(() => {
    resetField("skill");
  }, [family, resetField]);

  useEffect(() => {
    resetField(inputNames.family);
  }, [inputNames.family, resetField]);

  useEffect(() => {
    if ((skillValue?.length ?? 0) > 0 && !family) {
      setValue(inputNames.family, "all");
    }
  }, [skillValue, family, setValue, inputNames.family]);

  const familyOptions = getFamilyOptions(
    skills.map((currentSkill) => currentSkill.id),
    intl,
  );
  const notAvailable = intl.formatMessage(commonMessages.notAvailable);

  return (
    <div className="mb-6 flex flex-col gap-y-6">
      <Select
        id={inputNames.family}
        name={inputNames.family}
        nullSelection={intl.formatMessage(
          skillBrowserMessages.skillFamilyPlaceholder,
        )}
        trackUnsaved={false}
        doNotSort
        label={intl.formatMessage(skillBrowserMessages.skillFamily)}
        options={[
          ...familyOptions,
          ...filteredFamilies.map((skillFamily) => ({
            value: skillFamily.id,
            label: localizedString(skillFamily.name?.localized, {
              intl,
              fallback: notAvailable,
            }),
          })),
        ]}
      />
      <Combobox
        id="skill"
        name={name}
        isMulti={isMulti}
        trackUnsaved={false}
        total={filteredSkills.length}
        rules={rules}
        label={intl.formatMessage(skillBrowserMessages.skillSelection)}
        options={filteredSkills.map((currentSkill) => ({
          value: currentSkill.id,
          label: localizedString(currentSkill.name?.localized, {
            intl,
            fallback: notAvailable,
          }),
        }))}
      />
    </div>
  );
};

export default SkillBrowser;
