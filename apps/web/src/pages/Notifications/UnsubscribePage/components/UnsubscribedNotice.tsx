import { useIntl } from "react-intl";

import type { NotificationFamily } from "@gc-digital-talent/graphql";
import { Notice } from "@gc-digital-talent/ui";

import useFamilyOptions from "./useFamilyOptions";

// This mounts without a page load, so snap the focus manually
const focusOnMount = (element: HTMLElement | null) => element?.focus();

interface UnsubscribedNoticeProps {
  email: string;
  families: NotificationFamily[];
}

/** Shown after the unsubscribe mutation succeeds. */
const UnsubscribedNotice = ({ email, families }: UnsubscribedNoticeProps) => {
  const intl = useIntl();
  const familyOptions = useFamilyOptions();

  const familyList = intl.formatList(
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
      <Notice.Content>
        <p>
          {intl.formatMessage(
            {
              defaultMessage:
                "You have unsubscribed {email} from {families}. You can resubscribe at any time by signing in to your account and updating your notification preferences.",
              id: "3S+esd",
              description:
                "Message displayed after a user unsubscribes from email notifications",
            },
            { email, families: familyList },
          )}
        </p>
      </Notice.Content>
    </Notice.Root>
  );
};

export default UnsubscribedNotice;
