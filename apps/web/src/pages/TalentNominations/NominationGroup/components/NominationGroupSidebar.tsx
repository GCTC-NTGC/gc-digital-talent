import { useState } from "react";
import { defineMessage, useIntl, type MessageDescriptor } from "react-intl";

import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";
import richTextElements from "@gc-digital-talent/rich-text-elements";
import { Accordion, Card, Heading } from "@gc-digital-talent/ui";

import DownloadNominationDocxButton from "~/components/DownloadButton/DownloadNominationDocxButton";
import FieldDisplay from "~/components/FieldDisplay/FieldDisplay";
import adminMessages from "~/messages/adminMessages";
import { getFullNameLabel } from "~/utils/nameUtils";

import NominationGroupEvaluationDialog from "../../NominationGroupEvaluationDialog/NominationGroupEvaluationDialog";
import CommentsForm from "./CommentsForm";
import NominatedForList from "./NominatedForList";
import NominationNavigation from "./NominationNavigation/NominationNavigation";
import NominatorList from "./NominatorList";

type AccordionStates = "nominee-contact-information" | "comments" | "";

interface MaskedDisplayProps {
  value: string | null | undefined;
  canShow: boolean | null | undefined;
  maskedMessage: MessageDescriptor;
  defaultMessage: MessageDescriptor;
}

const MaskedDisplay = ({
  value,
  canShow,
  maskedMessage,
  defaultMessage,
}: MaskedDisplayProps) => {
  const intl = useIntl();

  if (!canShow) {
    return richTextElements.red(intl.formatMessage(maskedMessage));
  }

  if (!value) {
    return intl.formatMessage(defaultMessage);
  }

  return value;
};

export const NominationGroupSidebar_Fragment = graphql(/* GraphQL */ `
  fragment NominationGroupSidebar on TalentNominationGroup {
    id
    ...NominationGroupSidebarForList
    ...NominationGroupEvaluationDialog
    status {
      value
      label {
        localized
      }
    }
    nominee {
      id
      isVerifiedGovEmployee
      workEmail
      firstName
      lastName
      role
      preferredLang {
        label {
          localized
        }
      }
      classification {
        id
        groupAndLevel
      }
      department {
        name {
          localized
        }
      }
    }
    nominations {
      id
      ...NominatorList
      nominator {
        id
        firstName
        lastName
      }
    }
    consentToShareProfile
    ...CommentsForm
  }
`);

interface NominationGroupSidebarProps {
  talentNominationGroupQuery: FragmentType<
    typeof NominationGroupSidebar_Fragment
  >;
}

const NominationGroupSidebar = ({
  talentNominationGroupQuery,
}: NominationGroupSidebarProps) => {
  const intl = useIntl();

  const [accordionState, setAccordionState] = useState<AccordionStates>("");

  const talentNominationGroup = getFragment(
    NominationGroupSidebar_Fragment,
    talentNominationGroupQuery,
  );

  return (
    <>
      <Card className="mb-3 flex flex-col justify-center pb-3">
        <div className="flex justify-between">
          <p className="mb-1.5 text-sm text-gray-600 dark:text-gray-200">
            <MaskedDisplay
              value={
                talentNominationGroup.nominee?.classification?.groupAndLevel
              }
              canShow={talentNominationGroup.nominee?.isVerifiedGovEmployee}
              maskedMessage={defineMessage({
                defaultMessage: "No classification",
                id: "GewD8q",
                description:
                  "Placeholder for when the classification cannot be displayed",
              })}
              defaultMessage={commonMessages.notProvided}
            />
          </p>
          <DownloadNominationDocxButton
            id={talentNominationGroup.id}
            userId={talentNominationGroup.nominee?.id}
            consentToShareProfile={talentNominationGroup.consentToShareProfile}
          />
        </div>
        <Heading rank="h2" size="h6" className="mt-0 mb-3">
          {getFullNameLabel(
            talentNominationGroup.nominee?.firstName,
            talentNominationGroup.nominee?.lastName,
            intl,
          )}
        </Heading>
        <p className="mb-6">
          <MaskedDisplay
            value={talentNominationGroup.nominee?.department?.name?.localized}
            canShow={talentNominationGroup.nominee?.isVerifiedGovEmployee}
            maskedMessage={defineMessage({
              defaultMessage: "No organization",
              id: "wpNvbg",
              description:
                "Placeholder for when the department can not be displayed",
            })}
            defaultMessage={commonMessages.notProvided}
          />
        </p>
        <div className="w-full self-start">
          <NominationGroupEvaluationDialog query={talentNominationGroup} />
        </div>
        <Card.Separator space="sm" />
        <p>
          {intl.formatMessage({
            defaultMessage: "Nominated by",
            id: "ULsL3v",
            description: "Nominated by header",
          })}
        </p>
        <div className="self-start">
          <NominatorList
            query={unpackMaybes(talentNominationGroup.nominations)}
          />
        </div>
        <p className="mt-6 mb-1.5 font-bold">
          {intl.formatMessage({
            defaultMessage: "Nominated for",
            id: "OODa6h",
            description: "Nominated for header",
          })}
        </p>
        <NominatedForList
          nominationGroupSidebarForListQuery={talentNominationGroup}
        />
        <Card.Separator space="xs" />
        <Accordion.Root
          type="single"
          size="sm"
          value={accordionState}
          onValueChange={(value: AccordionStates) => setAccordionState(value)}
          collapsible
        >
          <Accordion.Item value="nominee-contact-information">
            <Accordion.Trigger as="h3">
              {intl.formatMessage({
                defaultMessage: "Nominee contact information",
                id: "W9HNlU",
                description: "Expandable to see nominee information",
              })}
            </Accordion.Trigger>
            <Accordion.Content>
              <div className="grid gap-6 wrap-anywhere xs:grid-cols-2 sm:grid-cols-1">
                <FieldDisplay
                  label={intl.formatMessage(commonMessages.workEmail)}
                >
                  {talentNominationGroup.nominee?.workEmail ??
                    intl.formatMessage(commonMessages.notProvided)}
                </FieldDisplay>
                <FieldDisplay
                  label={intl.formatMessage(
                    commonMessages.preferredCommunicationLanguage,
                  )}
                >
                  {localizedString(
                    talentNominationGroup.nominee?.preferredLang?.label
                      ?.localized,
                    {
                      intl,
                      fallback: intl.formatMessage(commonMessages.notProvided),
                    },
                  )}
                </FieldDisplay>
              </div>
            </Accordion.Content>
          </Accordion.Item>
          <Card.Separator space="xs" />
          <Accordion.Item value="comments">
            <Accordion.Trigger as="h3" className="pb-0">
              {intl.formatMessage(adminMessages.comments)}
            </Accordion.Trigger>
            <Accordion.Content className="pt-3">
              <CommentsForm nominationGroup={talentNominationGroup} />
            </Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
      </Card>
      <NominationNavigation />
    </>
  );
};

export default NominationGroupSidebar;
