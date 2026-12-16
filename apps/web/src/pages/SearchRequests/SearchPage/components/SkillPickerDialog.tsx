import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useQuery } from "urql";

import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  formMessages,
} from "@gc-digital-talent/i18n";
import { Button, Dialog, Pending } from "@gc-digital-talent/ui";

import SkillBrowser from "~/components/SkillBrowser/SkillBrowser";
import talentRequestMessages from "~/messages/talentRequestMessages";

const SkillPickerForm_Fragment = graphql(/* GraphQL */ `
  fragment SkillPickerForm on Skill {
    id
    name {
      localized
    }
    description {
      localized
    }
    ...SkillBrowser
  }
`);

const SkillPickerDialog_Query = graphql(/* GraphQL */ `
  query SkillPickerDialog {
    skills {
      ...SkillPickerForm
    }
  }
`);

export type SkillNames = Record<string, string>;

interface DialogFormValues {
  skills: string[];
}

interface SkillPickerFormProps {
  query: FragmentType<typeof SkillPickerForm_Fragment>[];
  initialSkills: string[];
  onSave: (ids: string[], names: SkillNames) => void;
}

const SkillPickerForm = ({
  query,
  initialSkills,
  onSave,
}: SkillPickerFormProps) => {
  const intl = useIntl();
  const skills = getFragment(SkillPickerForm_Fragment, query);
  const notAvailable = intl.formatMessage(commonMessages.notAvailable);
  const methods = useForm<DialogFormValues>({
    defaultValues: { skills: initialSkills },
  });
  const selectedIds = methods.watch("skills") ?? [];
  const selectedSkills = selectedIds
    .map((id) => skills.find((skill) => skill.id === id))
    .filter((skill) => !!skill);

  const handleSave = (values: DialogFormValues) => {
    const names: SkillNames = {};
    skills.forEach((skill) => {
      if (values.skills.includes(skill.id)) {
        names[skill.id] = localizedString(skill.name?.localized, {
          intl,
          fallback: notAvailable,
        });
      }
    });
    onSave(values.skills, names);
  };

  return (
    <FormProvider {...methods}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          e.stopPropagation();
          await methods.handleSubmit(handleSave)(e);
        }}
      >
        <p className="mb-6">
          {intl.formatMessage(talentRequestMessages.skillsNote)}
        </p>
        <SkillBrowser query={skills} name="skills" />
        <p className="mb-3 font-bold">
          {intl.formatMessage({
            defaultMessage: "Skill definitions",
            id: "T5cnR/",
            description:
              "Heading for the list of definitions of selected skills in the talent search skill dialog",
          })}
        </p>
        {selectedSkills.length > 0 && (
          <dl>
            {selectedSkills.map((skill) => (
              <div
                key={skill.id}
                className="border-b border-gray-200 p-6 last:border-b-0 odd:bg-gray-100/30 dark:border-gray-700 dark:odd:bg-gray-600 dark:even:bg-gray-600/80"
              >
                <dt className="mb-1 font-bold">
                  {localizedString(skill.name?.localized, {
                    intl,
                    fallback: notAvailable,
                  })}
                </dt>
                <dd className="text-sm">
                  {localizedString(skill.description?.localized, {
                    intl,
                    fallback: notAvailable,
                  })}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <Dialog.Footer>
          <Button type="submit" color="primary">
            {intl.formatMessage(formMessages.saveChanges)}
          </Button>
          <Dialog.Close>
            <Button type="button" mode="inline" color="warning">
              {intl.formatMessage(commonMessages.cancel)}
            </Button>
          </Dialog.Close>
        </Dialog.Footer>
      </form>
    </FormProvider>
  );
};

interface SkillPickerDialogProps {
  selectedSkills: string[];
  onSave: (ids: string[], names: SkillNames) => void;
}

const SkillPickerDialog = ({
  selectedSkills,
  onSave,
}: SkillPickerDialogProps) => {
  const intl = useIntl();
  const [open, setOpen] = useState(false);
  const [{ data, fetching, error }] = useQuery({
    query: SkillPickerDialog_Query,
    pause: !open,
  });
  const skills = unpackMaybes(data?.skills);

  const handleSave = (ids: string[], names: SkillNames) => {
    onSave(ids, names);
    setOpen(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>
        <Button type="button" color="primary">
          {intl.formatMessage(talentRequestMessages.addOrRemoveSkills)}
        </Button>
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Header>
          {intl.formatMessage(talentRequestMessages.addOrRemoveSkills)}
        </Dialog.Header>
        <Dialog.Body>
          <Pending fetching={fetching} error={error} inline>
            <SkillPickerForm
              query={skills}
              initialSkills={selectedSkills}
              onSave={handleSave}
            />
          </Pending>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default SkillPickerDialog;
