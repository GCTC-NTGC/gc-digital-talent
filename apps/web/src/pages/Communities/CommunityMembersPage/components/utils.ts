import type { IntlShape } from "react-intl";

import type { AuthRole } from "@gc-digital-talent/auth";
import { localizedString } from "@gc-digital-talent/i18n";

export const getTeamBasedRoleOptions = (roles: AuthRole[], intl: IntlShape) => {
  return roles.map((role) => ({
    label: localizedString(role.displayName?.localized, { intl }),
    value: role.id,
  }));
};
