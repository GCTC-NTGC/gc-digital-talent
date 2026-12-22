import { ReactPlugin } from "@microsoft/applicationinsights-react-js";
import * as AppInsights from "@microsoft/applicationinsights-web";

import { getRuntimeVariable } from "@gc-digital-talent/env";

const aiConnectionString = getRuntimeVariable(
  "APPLICATIONINSIGHTS_CONNECTION_STRING",
);

const reactPlugin = new ReactPlugin();

/**
 * Weird syntax here but it is required for pnpm
 *
 * REF: https://github.com/microsoft/TypeScript/issues/47663#issuecomment-1519138189
 */
const appInsights = new AppInsights.ApplicationInsights({
  config: {
    extensions: [reactPlugin],
    enableAutoRouteTracking: true,
    autoTrackPageVisitTime: true,
    disableFetchTracking: false,
    connectionString: aiConnectionString,
    // 3 = eUrlRedactionOptions.appendToDefault
    redactUrls: 3,
    redactQueryParams: ["firstName", "signature"],
  },
});

if (aiConnectionString) {
  appInsights.loadAppInsights();
}

export { reactPlugin, appInsights };
