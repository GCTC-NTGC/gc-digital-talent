import type { ReactNode } from "react";
import { useIntl } from "react-intl";

import { getRuntimeVariable } from "@gc-digital-talent/env";
import { graphql, type FragmentType } from "@gc-digital-talent/graphql";
import { Link, Notice } from "@gc-digital-talent/ui";

import PersonalInfo from "./PersonalInfo";

export const PersonalInfoBox_Fragment = graphql(/** GraphQL */ `
  fragment PersonalInfoBox on User {
    id
    firstName
    lastName
    telephone
    email
    preferredLang {
      value
      label {
        localized
      }
    }
  }
`);

interface AccountAndContactInformationProps {
  query: FragmentType<typeof PersonalInfoBox_Fragment>;
  footer?: boolean;
}

const PersonalInfoBox = ({
  query: personalInfoQuery,
  footer,
}: AccountAndContactInformationProps) => {
  const intl = useIntl();

  return (
    <Notice.Root>
      <Notice.Title>
        <PersonalInfo.Name query={personalInfoQuery} />
      </Notice.Title>
      <Notice.Content>
        <PersonalInfo.Details query={personalInfoQuery} />
      </Notice.Content>
      {footer ? (
        <Notice.Footer>
          {intl.formatMessage(
            {
              defaultMessage:
                "Does this information look incorrect? You can update it by <a>visiting your profile on CanadaLogin</a>.",
              id: "hbbeY8",
              description: "Footer for create account page",
            },
            {
              a: (chunks: ReactNode) => {
                const uri = getRuntimeVariable("OAUTH_MANAGE_ACCOUNT_URI");
                return uri ? (
                  <Link href={uri} color="black" size="sm">
                    {chunks}
                  </Link>
                ) : (
                  <span>{chunks}</span>
                );
              },
            },
          )}
        </Notice.Footer>
      ) : null}
    </Notice.Root>
  );
};
export default PersonalInfoBox;
