import BellSlashIcon from "@heroicons/react/24/outline/BellSlashIcon";
import type { ReactNode } from "react";
import type {
  FieldValues,
  SubmitHandler,
  UseFormReturn,
} from "react-hook-form";
import { FormProvider } from "react-hook-form";
import { useIntl } from "react-intl";
import type { CombinedError } from "urql";

import { extractValidationMessageKeys } from "@gc-digital-talent/client";
import { Submit } from "@gc-digital-talent/forms";
import {
  commonMessages,
  errorMessages,
  tryFindMessageDescriptor,
} from "@gc-digital-talent/i18n";
import { Card, Heading, Link, Notice } from "@gc-digital-talent/ui";

import useRoutes from "~/hooks/useRoutes";

const errorDescriptorFor = (error: CombinedError) => {
  const [firstKey] = extractValidationMessageKeys(error);
  return (
    (firstKey ? tryFindMessageDescriptor(firstKey) : null) ??
    errorMessages.unknownErrorRequestErrorTitle
  );
};

/** Rich text chunk that links to the notification settings, for use in messages. */
export const useNotificationsLink = () => {
  const paths = useRoutes();

  return (chunks: ReactNode) => (
    <Link href={`${paths.accountSettings()}#notification-settings`}>
      {chunks}
    </Link>
  );
};

interface UnsubscribeFormFrameProps<T extends FieldValues> {
  title: string;
  methods: UseFormReturn<T>;
  onSubmit: SubmitHandler<T>;
  mutationError?: CombinedError;
  /** The introduction and checklists. */
  children: ReactNode;
}

/** The card, heading, error notice and buttons shared by the unsubscribe forms. */
const UnsubscribeFormFrame = <T extends FieldValues>({
  title,
  methods,
  onSubmit,
  mutationError,
  children,
}: UnsubscribeFormFrameProps<T>) => {
  const intl = useIntl();
  const paths = useRoutes();
  const notificationsLink = useNotificationsLink();

  return (
    <Card space="lg">
      <Heading
        rank="h2"
        color="primary"
        icon={BellSlashIcon}
        center
        className="mt-0 mb-6 font-normal xs:justify-start xs:text-left"
      >
        {title}
      </Heading>
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          {children}
          {mutationError && (
            <Notice.Root color="error" className="mt-6">
              <Notice.Title defaultIcon as="h3">
                {intl.formatMessage(errorDescriptorFor(mutationError))}
              </Notice.Title>
              <Notice.Content>
                <p>
                  {intl.formatMessage(
                    {
                      defaultMessage:
                        "Your choices weren’t saved. Please try again, or <link>sign in</link> to your account to update your notification preferences.",
                      id: "nYnvKL",
                      description:
                        "Message displayed when unsubscribing from email notifications fails",
                    },
                    { link: notificationsLink },
                  )}
                </p>
              </Notice.Content>
            </Notice.Root>
          )}
          <Card.Separator className="mt-6 mb-6 sm:mt-9" />
          <div className="flex flex-col items-center gap-6 text-center xs:flex-row xs:text-left">
            <Submit
              text={intl.formatMessage({
                defaultMessage: "Save my choices",
                id: "GWp+W8",
                description:
                  "Button to unsubscribe from the chosen email notifications",
              })}
            />
            <Link color="warning" mode="inline" href={paths.home()}>
              {intl.formatMessage(commonMessages.cancel)}
            </Link>
          </div>
        </form>
      </FormProvider>
    </Card>
  );
};

export default UnsubscribeFormFrame;
