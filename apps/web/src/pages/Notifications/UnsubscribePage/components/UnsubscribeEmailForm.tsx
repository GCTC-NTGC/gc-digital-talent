import type { SubmitHandler } from "react-hook-form";
import { useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation } from "urql";

import { Checklist } from "@gc-digital-talent/forms";
import type { NotificationFamily } from "@gc-digital-talent/graphql";
import { graphql } from "@gc-digital-talent/graphql";

import UnsubscribeFormFrame, {
  useNotificationsLink,
} from "./UnsubscribeFormFrame";
import messages from "./messages";
import useFamilyOptions from "./useFamilyOptions";

const UnsubscribeFromEmailNotifications_Mutation = graphql(/* GraphQL */ `
  mutation UnsubscribeFromEmailNotifications(
    $email: Email!
    $signature: String!
    $families: [NotificationFamily!]!
  ) {
    unsubscribeFromEmailNotifications(
      email: $email
      signature: $signature
      families: $families
    )
  }
`);

interface FormValues {
  families: NotificationFamily[];
}

interface UnsubscribeEmailFormProps {
  title: string;
  email: string;
  signature: string;
  onUnsubscribed: (families: NotificationFamily[]) => void;
}

/** Lets the owner of an email address pick which notification families to unsubscribe it from. */
const UnsubscribeEmailForm = ({
  title,
  email,
  signature,
  onUnsubscribed,
}: UnsubscribeEmailFormProps) => {
  const intl = useIntl();
  const notificationsLink = useNotificationsLink();
  const familyOptions = useFamilyOptions();
  const [{ error: mutationError }, executeMutation] = useMutation(
    UnsubscribeFromEmailNotifications_Mutation,
  );
  const methods = useForm<FormValues>({
    defaultValues: { families: [] },
  });

  const handleSubmit: SubmitHandler<FormValues> = async ({ families }) => {
    const result = await executeMutation({ email, signature, families });
    if (result.data?.unsubscribeFromEmailNotifications) {
      onUnsubscribed(families);
    }
  };

  return (
    <UnsubscribeFormFrame
      title={title}
      methods={methods}
      onSubmit={handleSubmit}
      mutationError={mutationError}
    >
      <p className="mb-3">
        {intl.formatMessage(
          {
            defaultMessage:
              "Select the notifications you would like to unsubscribe {email} from.",
            id: "nUIxDE",
            description:
              "Introduction to the form for choosing email notifications to unsubscribe from",
          },
          { email },
        )}
      </p>
      <p className="mb-6">
        {intl.formatMessage(
          {
            defaultMessage:
              "<link>Sign in</link> to your account to resubscribe, manage your preferences in more detail, or update settings for other email addresses.",
            id: "bFC9kD",
            description:
              "Explains how to resubscribe to email notifications or manage other email addresses",
          },
          { link: notificationsLink },
        )}
      </p>
      <Checklist
        idPrefix="families"
        name="families"
        legend={intl.formatMessage({
          defaultMessage: "Unsubscribe options",
          id: "s63iu1",
          description:
            "Legend for the list of email notifications to unsubscribe from",
        })}
        items={familyOptions}
        rules={{
          required: intl.formatMessage(messages.nothingChosen),
        }}
      />
    </UnsubscribeFormFrame>
  );
};

export default UnsubscribeEmailForm;
