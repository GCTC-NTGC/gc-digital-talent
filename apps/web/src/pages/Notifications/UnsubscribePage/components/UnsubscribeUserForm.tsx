import type { SubmitHandler } from "react-hook-form";
import { useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation } from "urql";

import { Checklist } from "@gc-digital-talent/forms";
import { NotificationFamily, graphql } from "@gc-digital-talent/graphql";

import UnsubscribeFormFrame, {
  useNotificationsLink,
} from "./UnsubscribeFormFrame";
import messages from "./messages";
import useFamilyOptions from "./useFamilyOptions";

const UnsubscribeUserFromEmailNotifications_Mutation = graphql(/* GraphQL */ `
  mutation UnsubscribeUserFromEmailNotifications(
    $userId: UUID!
    $signature: String!
    $contactEmailFamilies: [NotificationFamily!]
    $workEmailFamilies: [NotificationFamily!]
  ) {
    unsubscribeUserFromEmailNotifications(
      userId: $userId
      signature: $signature
      contactEmailFamilies: $contactEmailFamilies
      workEmailFamilies: $workEmailFamilies
    )
  }
`);

export interface UserUnsubscribeChoices {
  contactEmailFamilies: NotificationFamily[];
  workEmailFamilies: NotificationFamily[];
}

interface UnsubscribeUserFormProps {
  title: string;
  userId: string;
  signature: string;
  firstName?: string | null;
  hasWorkEmail?: boolean;
  onUnsubscribed: (choices: UserUnsubscribeChoices) => void;
}

/** Lets a user pick which notification families to unsubscribe their contact and work emails from. */
const UnsubscribeUserForm = ({
  title,
  userId,
  signature,
  firstName,
  hasWorkEmail = false,
  onUnsubscribed,
}: UnsubscribeUserFormProps) => {
  const intl = useIntl();
  const notificationsLink = useNotificationsLink();
  const familyOptions = useFamilyOptions();
  // System messages always go to the contact email, so it can't be unsubscribed
  const contactEmailFamilyOptions = familyOptions.filter(
    (option) => option.value !== NotificationFamily.SystemMessage,
  );
  const [{ error: mutationError }, executeMutation] = useMutation(
    UnsubscribeUserFromEmailNotifications_Mutation,
  );
  const methods = useForm<UserUnsubscribeChoices>({
    defaultValues: { contactEmailFamilies: [], workEmailFamilies: [] },
  });

  // Either list may be empty, but not both.
  const somethingChosen = () => {
    const { contactEmailFamilies, workEmailFamilies } = methods.getValues();
    return (
      contactEmailFamilies.length + workEmailFamilies.length > 0 ||
      intl.formatMessage(messages.nothingChosen)
    );
  };

  const handleSubmit: SubmitHandler<UserUnsubscribeChoices> = async (
    choices,
  ) => {
    const result = await executeMutation({ userId, signature, ...choices });
    if (result.data?.unsubscribeUserFromEmailNotifications) {
      onUnsubscribed(choices);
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
        {firstName && (
          <>
            {intl.formatMessage(
              {
                defaultMessage: "Hi {firstName}.",
                id: "rr6+ji",
                description:
                  "Greeting to the user at the start of the form for choosing email notifications to unsubscribe from",
              },
              { firstName },
            )}{" "}
          </>
        )}
        {intl.formatMessage({
          defaultMessage:
            "Select the notifications you would like to unsubscribe from.",
          id: "wStYEm",
          description:
            "Introduction to the form for choosing email notifications to unsubscribe from",
        })}
      </p>
      <p className="mb-6">
        {intl.formatMessage(
          {
            defaultMessage:
              "<link>Sign in</link> to your account to resubscribe or manage your preferences in more detail.",
            id: "ux8mjz",
            description:
              "Explains how to resubscribe to email notifications on the form for both contact and work email",
          },
          { link: notificationsLink },
        )}
      </p>
      <div className="flex flex-col gap-6">
        <Checklist
          idPrefix="contactEmailFamilies"
          name="contactEmailFamilies"
          legend={intl.formatMessage({
            defaultMessage: "Contact email options",
            id: "cGxQRp",
            description:
              "Legend for the list of contact email notifications to unsubscribe from",
          })}
          items={contactEmailFamilyOptions}
          rules={{ validate: somethingChosen, deps: ["workEmailFamilies"] }}
        />
        {hasWorkEmail && (
          <Checklist
            idPrefix="workEmailFamilies"
            name="workEmailFamilies"
            legend={intl.formatMessage({
              defaultMessage: "Work email options",
              id: "xLpPay",
              description:
                "Legend for the list of work email notifications to unsubscribe from",
            })}
            items={familyOptions}
            rules={{
              validate: somethingChosen,
              deps: ["contactEmailFamilies"],
            }}
          />
        )}
      </div>
    </UnsubscribeFormFrame>
  );
};

export default UnsubscribeUserForm;
