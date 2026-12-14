import { useIntl } from "react-intl";

import {
  errorMessages,
  tryFindMessageDescriptor,
} from "@gc-digital-talent/i18n";
import { Notice } from "@gc-digital-talent/ui";

/** Shown when the link is missing the email or signature. */
const InvalidLinkNotice = () => {
  const intl = useIntl();

  return (
    // Big top margin so that the small card covers the hero fold
    <Notice.Root color="error" mode="card" className="mt-18">
      <Notice.Title defaultIcon as="h2">
        {intl.formatMessage(
          tryFindMessageDescriptor("UNSUBSCRIBE_LINK_INVALID") ??
            errorMessages.unknownErrorRequestErrorTitle,
        )}
      </Notice.Title>
    </Notice.Root>
  );
};

export default InvalidLinkNotice;
