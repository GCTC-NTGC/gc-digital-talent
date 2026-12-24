import { useIntl } from "react-intl";

import { ErrorCode } from "@gc-digital-talent/graphql";
import { apiMessages } from "@gc-digital-talent/i18n";
import { Notice } from "@gc-digital-talent/ui";

/** Shown when the link is missing the signature, or the email or user ID. */
const InvalidLinkNotice = () => {
  const intl = useIntl();

  return (
    // Big top margin so that the small card covers the hero fold
    <Notice.Root color="error" mode="card" className="mt-18">
      <Notice.Title defaultIcon as="h2">
        {intl.formatMessage(apiMessages[ErrorCode.UnsubscribeLinkInvalid])}
      </Notice.Title>
    </Notice.Root>
  );
};

export default InvalidLinkNotice;
