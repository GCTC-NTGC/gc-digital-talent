import { useIntl } from "react-intl";

import type { CheckboxOption } from "@gc-digital-talent/forms";
import { NotificationFamily } from "@gc-digital-talent/graphql";

/** The notification families a user can unsubscribe from, with their labels. */
const useFamilyOptions = () => {
  const intl = useIntl();

  return [
    {
      value: NotificationFamily.SystemMessage,
      label: intl.formatMessage({
        defaultMessage: "System messages",
        id: "HBmwNb",
        description: "Title for system messages checklist",
      }),
    },
    {
      value: NotificationFamily.ApplicationUpdate,
      label: intl.formatMessage({
        defaultMessage: "Application updates",
        id: "v21LPW",
        description: "Title for application updates checklist",
      }),
    },
    {
      value: NotificationFamily.JobAlert,
      label: intl.formatMessage({
        defaultMessage: "Job alerts",
        id: "fRoNIK",
        description: "Title for job alerts checklist",
      }),
    },
  ] satisfies CheckboxOption[];
};

export default useFamilyOptions;
