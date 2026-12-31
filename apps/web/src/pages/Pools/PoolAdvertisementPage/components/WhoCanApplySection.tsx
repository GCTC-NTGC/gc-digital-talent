import type { ReactNode } from "react";
import { useIntl } from "react-intl";

import { RichTextRenderer, htmlToRichTextJSON } from "@gc-digital-talent/forms";
import {
  getFragment,
  graphql,
  type FragmentType,
  SelectionScope,
  AreaOfSelectionScope,
  LandClaimAgreements,
  PoolAreaOfSelection,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { getLocale, type Locales } from "@gc-digital-talent/i18n";
import { Card, Link, Ul } from "@gc-digital-talent/ui";

const veteranMobilityLink = (locale: Locales, chunks: ReactNode) => (
  <Link
    external
    newTab
    href={
      locale === "en"
        ? "https://www.canada.ca/en/public-service-commission/jobs/services/gc-jobs/canadian-armed-forces-members-veterans.html"
        : "https://www.canada.ca/fr/commission-fonction-publique/emplois/services/emplois-gc/anciens-combattants-militaires.html"
    }
  >
    {chunks}
  </Link>
);

const WhoCanApplySection_Fragment = graphql(/** GraphQL */ `
  fragment WhoCanApplySection on Pool {
    selectionScope {
      value
    }
    areaOfSelection {
      value
    }
    areaOfSelectionScope {
      value
    }
    customAreaOfSelection {
      localized
    }
    department {
      areaOfSelection {
        localized
      }
    }
    landClaimAgreements {
      value
    }
  }
`);

interface WhoCanApplySectionProps {
  query: FragmentType<typeof WhoCanApplySection_Fragment>;
}

const WhoCanApplySection = ({ query }: WhoCanApplySectionProps) => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const pool = getFragment(WhoCanApplySection_Fragment, query);
  const isInternal = pool.selectionScope?.value
    ? pool.selectionScope.value === SelectionScope.Internal
    : pool.areaOfSelection?.value === PoolAreaOfSelection.Employees;
  const landClaimAgreements = unpackMaybes(pool.landClaimAgreements).flatMap(
    (agreement) => agreement.value,
  );
  let areaOfSelectionScopeMsg: string | null =
    pool.customAreaOfSelection?.localized ?? null;

  if (pool.areaOfSelectionScope?.value === AreaOfSelectionScope.Department) {
    areaOfSelectionScopeMsg =
      pool.department?.areaOfSelection?.localized ?? null;
  }

  if (pool.areaOfSelectionScope?.value === AreaOfSelectionScope.National) {
    areaOfSelectionScopeMsg = intl.formatMessage({
      defaultMessage:
        "Persons residing in Canada, and Canadian citizens and Permanent residents abroad may apply.",
      id: "/AHBqm",
      description: "Message displayed for a nationally scoped job poster",
    });
  }

  return (
    <Card>
      <Ul space="sm">
        <li>
          {isInternal
            ? intl.formatMessage({
                defaultMessage: "This is an internally advertised opportunity.",
                id: "qa+TWK",
                description: "Message displayed for an internal job poster",
              })
            : intl.formatMessage({
                defaultMessage:
                  "This is an externally advertised opportunity. Job application is open to the public.",
                id: "V8Xcix",
                description: "Message displayed for an external poster",
              })}
        </li>
        {areaOfSelectionScopeMsg && (
          <li>
            <RichTextRenderer
              node={htmlToRichTextJSON(areaOfSelectionScopeMsg)}
            />
          </li>
        )}
        <li>
          {isInternal
            ? intl.formatMessage(
                {
                  defaultMessage:
                    "Eligible veterans and CAF members may apply. Learn more about <link>mobility for veterans and CAF members</link>.",
                  id: "a1wxA1",
                  description:
                    "Message for CAF mobility on internal job poster",
                },
                { link: (chunks) => veteranMobilityLink(locale, chunks) },
              )
            : intl.formatMessage(
                {
                  defaultMessage:
                    "Preference will be given to veterans first, followed by Canadian citizens and permanent residents. Learn more about <link>preference to veterans</link>.",
                  id: "f0XpvH",
                  description:
                    "Message displayed for priority on an external job poster",
                },
                {
                  link: (chunks) => veteranMobilityLink(locale, chunks),
                },
              )}
        </li>
        {landClaimAgreements.includes(LandClaimAgreements.Yukon) && (
          <li>
            {intl.formatMessage({
              defaultMessage:
                "For positions located in the Yukon, qualified Yukon First Nations will be appointed first, followed by qualified Indigenous persons.",
              id: "1OVeWT",
              description:
                "Message for a job poster that is within the Yukon land claim agreement",
            })}
          </li>
        )}
        {landClaimAgreements.includes(LandClaimAgreements.Nunavut) && (
          <li>
            {intl.formatMessage({
              defaultMessage:
                "For positions located in Nunavut, qualified Inuit enrolled under the Nunavut Agreement will be appointed first.",
              id: "QnMWOg",
              description:
                "Message for a job poster that is within the Nunavut land claim agreement",
            })}
          </li>
        )}
      </Ul>
    </Card>
  );
};

export default WhoCanApplySection;
