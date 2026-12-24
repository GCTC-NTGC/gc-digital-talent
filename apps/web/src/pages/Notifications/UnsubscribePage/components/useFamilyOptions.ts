import { useIntl } from "react-intl";

import { NotificationFamily } from "@gc-digital-talent/graphql";

/** The notification families a user can unsubscribe from, with their labels. */
const useFamilyOptions = (
  emailType: "contact" | "work" | "all",
): { value: NotificationFamily; label: string }[] => {
  const intl = useIntl();

  const systemMessages = {
    value: NotificationFamily.SystemMessage,
    label: intl.formatMessage({
      defaultMessage: "System messages",
      id: "HBmwNb",
      description: "Title for system messages checklist",
    }),
  };
  const applicationUpdates = {
    value: NotificationFamily.ApplicationUpdate,
    label: intl.formatMessage({
      defaultMessage: "Application updates",
      id: "v21LPW",
      description: "Title for application updates checklist",
    }),
  };
  const jobAlerts = {
    value: NotificationFamily.JobAlert,
    label: intl.formatMessage({
      defaultMessage: "Job alerts",
      id: "fRoNIK",
      description: "Title for job alerts checklist",
    }),
  };

  const options = {
    all: [systemMessages, applicationUpdates, jobAlerts],
    contact: [applicationUpdates, jobAlerts],
    work: [systemMessages, applicationUpdates, jobAlerts],
  };

  return options[emailType];
};

export default useFamilyOptions;
