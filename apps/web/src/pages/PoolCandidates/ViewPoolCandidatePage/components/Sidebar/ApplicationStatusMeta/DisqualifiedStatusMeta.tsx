import { useIntl } from "react-intl";

import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { localizedString } from "@gc-digital-talent/i18n";

import FieldDisplay from "~/components/FieldDisplay/FieldDisplay";
import applicationMessages from "~/messages/applicationMessages";

const DisqualifiedStatusMeta_Fragment = graphql(/** GraphQL */ `
  fragment DisqualifiedStatusMeta on PoolCandidate {
    applicationStatusData {
      disqualificationReason {
        label {
          localized
        }
      }
    }
  }
`);

interface DisqualifiedStatusMetaProps {
  query: FragmentType<typeof DisqualifiedStatusMeta_Fragment>;
}

const DisqualifiedStatusMeta = ({ query }: DisqualifiedStatusMetaProps) => {
  const intl = useIntl();
  const application = getFragment(DisqualifiedStatusMeta_Fragment, query);

  return (
    <FieldDisplay label={intl.formatMessage(applicationMessages.reason)}>
      <span className="text-gray-600 dark:text-gray-200">
        {localizedString(
          application.applicationStatusData?.disqualificationReason?.label
            .localized,
          { intl },
        )}
      </span>
    </FieldDisplay>
  );
};

export default DisqualifiedStatusMeta;
