import { useIntl } from "react-intl";

import type { NotificationFamily } from "@gc-digital-talent/graphql";
import { Notice } from "@gc-digital-talent/ui";

import useFamilyOptions from "./useFamilyOptions";
import type { UserUnsubscribeChoices } from "./UnsubscribeUserForm";

// This mounts without a page load, so snap the focus manually
const focusOnMount = (element: HTMLElement | null) => element?.focus();

/** What was unsubscribed: one email address, or a user's contact and work emails. */
export type UnsubscribeResult =
  { email: string; families: NotificationFamily[] } | UserUnsubscribeChoices;

interface UnsubscribedNoticeProps {
  result: UnsubscribeResult;
}

/** Shown after the unsubscribe mutation succeeds. */
const UnsubscribedNotice = ({ result }: UnsubscribedNoticeProps) => {
  const intl = useIntl();
  const familyOptions = useFamilyOptions();

  const familyList = (families: NotificationFamily[]) =>
    intl.formatList(
      familyOptions
        .filter((option) => families.includes(option.value))
        .map((option) => option.label.toLocaleLowerCase(intl.locale)),
      { type: "conjunction" },
    );

  return (
    // Big top margin so that the small card covers the hero fold
    <Notice.Root
      ref={focusOnMount}
      tabIndex={-1}
      color="success"
      mode="card"
      className="mt-18"
    >
      <Notice.Title defaultIcon as="h2">
        {intl.formatMessage({
          defaultMessage: "You’ve successfully unsubscribed",
          id: "HPfJ1g",
          description:
            "Title displayed after a user unsubscribes from email notifications",
        })}
      </Notice.Title>
      <Notice.Content className="flex flex-col gap-3">
        {"email" in result ? (
          <p>
            {intl.formatMessage(
              {
                defaultMessage:
                  "You have unsubscribed {email} from {families}. You can resubscribe at any time by signing in to your account and updating your notification preferences.",
                id: "3S+esd",
                description:
                  "Message displayed after a user unsubscribes from email notifications",
              },
              { email: result.email, families: familyList(result.families) },
            )}
          </p>
        ) : (
          <>
            {result.contactEmailFamilies.length > 0 && (
              <p>
                {intl.formatMessage(
                  {
                    defaultMessage:
                      "Your contact email is unsubscribed from {families}.",
                    id: "ezVciv",
                    description:
                      "Message displayed after a user unsubscribes their contact email from email notifications",
                  },
                  { families: familyList(result.contactEmailFamilies) },
                )}
              </p>
            )}
            {result.workEmailFamilies.length > 0 && (
              <p>
                {intl.formatMessage(
                  {
                    defaultMessage:
                      "Your work email is unsubscribed from {families}.",
                    id: "Unbp1x",
                    description:
                      "Message displayed after a user unsubscribes their work email from email notifications",
                  },
                  { families: familyList(result.workEmailFamilies) },
                )}
              </p>
            )}
            <p>
              {intl.formatMessage({
                defaultMessage:
                  "You can resubscribe at any time by signing in to your account and updating your notification preferences.",
                id: "KRi4tz",
                description:
                  "Message displayed after a user unsubscribes their contact and work emails from email notifications",
              })}
            </p>
          </>
        )}
      </Notice.Content>
    </Notice.Root>
  );
};

export default UnsubscribedNotice;
