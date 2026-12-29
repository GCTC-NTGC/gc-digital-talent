import FolderOpenIcon from "@heroicons/react/24/outline/FolderOpenIcon";
import { useIntl } from "react-intl";

import {
  getFragment,
  graphql,
  type FragmentType,
  type TalentRequestSource,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  type GenericLocalizedEnum,
} from "@gc-digital-talent/i18n";
import { Ul } from "@gc-digital-talent/ui";

import BoolCheckIcon from "~/components/BoolCheckIcon/BoolCheckIcon";
import FieldDisplay from "~/components/FieldDisplay/FieldDisplay";
import talentRequestMessages from "~/messages/talentRequestMessages";

import TalentRequestSectionCard from "./TalentRequestSectionCard";

const TalentRequestSourcesCard_Fragment = graphql(/** GraphQL */ `
  fragment TalentRequestSourcesCard on TalentRequest {
    applicantFilter {
      qualifiedInClassifications {
        id
        groupAndLevel
      }
      qualifiedInWorkStreams {
        id
        name {
          localized
        }
      }
      pools {
        id
        displayName {
          display {
            localized
          }
        }
      }
      community {
        name {
          localized
        }
      }
      talentSources {
        value
      }
    }
  }
`);

interface TalentRequestSourcesCardProps {
  query: FragmentType<typeof TalentRequestSourcesCard_Fragment>;
  talentSourceOptions: GenericLocalizedEnum<TalentRequestSource>[];
}

const TalentRequestSourcesCard = ({
  query,
  talentSourceOptions,
}: TalentRequestSourcesCardProps) => {
  const intl = useIntl();
  const { applicantFilter } = getFragment(
    TalentRequestSourcesCard_Fragment,
    query,
  );
  const notProvided = intl.formatMessage(commonMessages.notProvided);

  const classifications = unpackMaybes(
    applicantFilter?.qualifiedInClassifications,
  );
  const pools = unpackMaybes(applicantFilter?.pools);
  const workStreams = unpackMaybes(applicantFilter?.qualifiedInWorkStreams);

  const selectedTalentSources = unpackMaybes(
    applicantFilter?.talentSources?.map((source) => source?.value),
  );

  return (
    <TalentRequestSectionCard
      title={intl.formatMessage(talentRequestMessages.sourceOfTalent)}
      subtitle={intl.formatMessage({
        defaultMessage: "This is where your candidates come from.",
        id: "RBSXa2",
        description: "Description of the talent request users sources",
      })}
      icon={FolderOpenIcon}
      color="secondary"
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <FieldDisplay
          label={intl.formatMessage({
            defaultMessage: "Target classification(s)",
            id: "+vI/WA",
            description: "Label for a talent requests classification criteria",
          })}
        >
          {classifications.length > 0 ? (
            <Ul>
              {classifications.map(({ id, groupAndLevel }) => (
                <li key={id}>{groupAndLevel}</li>
              ))}
            </Ul>
          ) : (
            notProvided
          )}
        </FieldDisplay>
        <FieldDisplay
          label={intl.formatMessage(talentRequestMessages.talentSource)}
        >
          <Ul unStyled noIndent inside>
            {talentSourceOptions.map((source) => (
              <li key={source.value}>
                <BoolCheckIcon
                  value={selectedTalentSources.includes(source.value)}
                  trueLabel={intl.formatMessage({
                    defaultMessage: "Selected",
                    id: "W9zlhl",
                    description: "Label when an item is selected",
                  })}
                  falseLabel={intl.formatMessage(commonMessages.notSelected)}
                >
                  {localizedString(source.label, { intl })}
                </BoolCheckIcon>
              </li>
            ))}
          </Ul>
        </FieldDisplay>
        <FieldDisplay
          label={intl.formatMessage({
            defaultMessage: "Target work stream(s)",
            id: "QFk8ZF",
            description: "Label for a talent requests work stream criteria",
          })}
        >
          {workStreams.length > 0 ? (
            <Ul>
              {workStreams.map(({ id, name }) => (
                <li key={id}>
                  {localizedString(name, {
                    intl,
                    fallback: commonMessages.notProvided,
                  })}
                </li>
              ))}
            </Ul>
          ) : (
            notProvided
          )}
        </FieldDisplay>
      </div>
      <TalentRequestSectionCard.Separator />
      <FieldDisplay
        label={intl.formatMessage(talentRequestMessages.community)}
        className="mb-6"
      >
        {localizedString(applicantFilter?.community?.name, {
          intl,
          fallback: commonMessages.notProvided,
        })}
      </FieldDisplay>
      <FieldDisplay
        label={intl.formatMessage({
          defaultMessage: "Requested pool(s)",
          id: "Fl1K8W",
          description: "Label for the pools being sourced for a talent request",
        })}
      >
        {pools.length > 0 ? (
          <Ul>
            {pools.map(({ id, displayName }) => (
              <li key={id}>
                {localizedString(displayName?.display, {
                  intl,
                  fallback: commonMessages.notProvided,
                })}
              </li>
            ))}
          </Ul>
        ) : (
          notProvided
        )}
      </FieldDisplay>
    </TalentRequestSectionCard>
  );
};

export default TalentRequestSourcesCard;
