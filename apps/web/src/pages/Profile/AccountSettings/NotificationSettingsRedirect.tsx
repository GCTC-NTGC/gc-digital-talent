import { Navigate } from "react-router";

import { ROLE_NAME } from "@gc-digital-talent/auth";

import RequireAuth from "~/components/RequireAuth/RequireAuth";
import useRoutes from "~/hooks/useRoutes";

/** Redirects to the notification settings section of the account settings page.
 * This only exists because our login redirect loses URL fragments.
 * The redirect, route, and useRoute path can be removed once #19123 is completed.
 */
const NotificationSettingsRedirect = () => {
  const paths = useRoutes();

  return (
    <Navigate to={`${paths.accountSettings()}#notification-settings`} replace />
  );
};

const Component = () => (
  <RequireAuth roles={[ROLE_NAME.BaseUser]}>
    <NotificationSettingsRedirect />
  </RequireAuth>
);

Component.displayName = "NotificationSettingsRedirect";

export default Component;
