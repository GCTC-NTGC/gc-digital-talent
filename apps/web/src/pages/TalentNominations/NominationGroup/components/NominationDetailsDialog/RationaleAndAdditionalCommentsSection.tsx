import { useIntl } from "react-intl";

import {
  getFragment,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { notEmpty } from "@gc-digital-talent/helpers";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";
import { Heading, Ul } from "@gc-digital-talent/ui";

import FieldDisplay from "~/components/FieldDisplay/FieldDisplay";

const TalentNominationDetailsDialogRationaleAndAdditionalComments_Fragment =
  graphql(/* GraphQL */ `
    fragment TalentNominationDetailsDialogRationaleAndAdditionalComments on TalentNomination {
      nominationRationale
      skills {
        id
        name {
          localized
        }
      }
      additionalComments
      talentNominationEvent {
        includeLeadershipCompetencies
      }
    }
  `);

interface RationaleAndAdditionalCommentsSectionProps {
  query: FragmentType<
    typeof TalentNominationDetailsDialogRationaleAndAdditionalComments_Fragment
  >;
}

const RationaleAndAdditionalCommentsSection = ({
  query,
}: RationaleAndAdditionalCommentsSectionProps) => {
  const intl = useIntl();
  const nomination = getFragment(
    TalentNominationDetailsDialogRationaleAndAdditionalComments_Fragment,
    query,
  );

  const nullMessage = intl.formatMessage(commonMessages.notFound);

  const notProvidedMessage = intl.formatMessage(commonMessages.notProvided);

  return (
    <div>
      <Heading rank="h3" size="h6" className="mt-0 mb-6">
        {intl.formatMessage({
          defaultMessage: "Rationale and additional comments",
          id: "LA0AM1",
          description: "Heading for rationale step of a talent nomination",
        })}
      </Heading>
      <div className="flex flex-col gap-6">
        <FieldDisplay
          label={intl.formatMessage({
            defaultMessage: "Nomination rationale",
            id: "jokoVA",
            description: "Label for a nomination's rationale",
          })}
        >
          {nomination.nominationRationale ?? nullMessage}
        </FieldDisplay>
        {nomination.talentNominationEvent.includeLeadershipCompetencies ? (
          <FieldDisplay
            label={intl.formatMessage({
              defaultMessage: "Top 3 key leadership competencies",
              id: "6M8rIa",
              description:
                "Label for a nominations leadership skill competencies",
            })}
          >
            <Ul space="lg" className="mt-1.5">
              {nomination.skills?.filter(notEmpty).map((skill) => (
                <li key={skill.id}>
                  {localizedString(skill.name, {
                    intl,
                    fallback: commonMessages.notFound,
                  })}
                </li>
              ))}
            </Ul>
          </FieldDisplay>
        ) : null}
        <FieldDisplay
          label={intl.formatMessage({
            defaultMessage: "Additional comments",
            id: "IBLDnY",
            description:
              "Label for additional comments on a nomination's rationale",
          })}
        >
          {nomination.additionalComments ?? notProvidedMessage}
        </FieldDisplay>
      </div>
    </div>
  );
};

export default RationaleAndAdditionalCommentsSection;
