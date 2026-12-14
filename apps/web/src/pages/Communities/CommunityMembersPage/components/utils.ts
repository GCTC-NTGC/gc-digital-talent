import type { IntlShape } from "react-intl";

import type { AuthRole } from "@gc-digital-talent/auth";
import { commonMessages } from "@gc-digital-talent/i18n";

export const getTeamBasedRoleOptions = (roles: AuthRole[], intl: IntlShape) => {
  return roles.map((role) => ({
    label:
      role.displayName?.localized ??
      intl.formatMessage(commonMessages.notAvailable),
    value: role.id,
  }));
};
