import PencilSquareIcon from "@heroicons/react/24/outline/PencilSquareIcon";
import { useIntl } from "react-intl";

import { formatDate, parseDateTimeUtc } from "@gc-digital-talent/date-helpers";
import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";
import type { HeadingRank } from "@gc-digital-talent/ui";
import { PreviewList } from "@gc-digital-talent/ui";

import { NominationMetaDataDate } from "~/components/NominationMetaDataDate/NominationMetaDataDate";
import ReviewTalentNominationDialog from "~/components/ReviewTalentNominationDialog/ReviewTalentNominationDialog";
import { useMetaDataTalentNominationChip } from "~/hooks/useMetaDataTalentNominationChip";
import useRoutes from "~/hooks/useRoutes";
import { getFullNameLabel } from "~/utils/nameUtils";

const PreviewListItemTalentNomination_Fragment = graphql(/* GraphQL */ `
  fragment PreviewListItemTalentNomination on TalentNomination {
    id
    createdAt
    submittedAt
    talentNominationEvent {
      name {
        localized
      }
      closeDate
    }
    nominee {
      firstName
      lastName
    }
    ...ReviewTalentNominationDialog
  }
`);

interface TalentNominationListItemProps {
  headingAs?: HeadingRank;
  displayCreatedDate: boolean;
  talentNominationListItemQuery: FragmentType<
    typeof PreviewListItemTalentNomination_Fragment
  >;
}

const TalentNominationListItem = ({
  headingAs,
  displayCreatedDate,
  talentNominationListItemQuery,
}: TalentNominationListItemProps) => {
  const intl = useIntl();
  const paths = useRoutes();

  const talentNominationListItemFragment = getFragment(
    PreviewListItemTalentNomination_Fragment,
    talentNominationListItemQuery,
  );

  const fullName = getFullNameLabel(
    talentNominationListItemFragment.nominee?.firstName,
    talentNominationListItemFragment.nominee?.lastName,
    intl,
  );
  const localizedDateString = talentNominationListItemFragment.createdAt
    ? formatDate({
        date: parseDateTimeUtc(talentNominationListItemFragment.createdAt),
        formatString: "p PPP",
        intl,
      })
    : intl.formatMessage(commonMessages.notProvided);
  const title = displayCreatedDate
    ? `${fullName} (${localizedDateString})`
    : fullName;
  const statusChip = useMetaDataTalentNominationChip({
    submittedAt: talentNominationListItemFragment.submittedAt,
  });
  const nominationEventName = localizedString(
    talentNominationListItemFragment.talentNominationEvent?.name?.localized,
    { intl, fallback: intl.formatMessage(commonMessages.notFound) },
  );

  type MetaDataProps = React.ComponentProps<
    typeof PreviewList.Item
  >["metaData"];
  type MetaDataPropItem = MetaDataProps[number];
  const metaDataProps: MetaDataPropItem[] = [
    {
      key: "status",
      type: "chip",
      color: statusChip.color,
      children: statusChip.label,
    },
    {
      key: "name",
      type: "text",
      children: nominationEventName,
    },
    {
      key: "date",
      type: "text",
      children: (
        <NominationMetaDataDate
          closeDate={
            talentNominationListItemFragment.talentNominationEvent.closeDate
          }
          submittedAt={talentNominationListItemFragment.submittedAt}
        />
      ),
    },
  ];

  return (
    <>
      <PreviewList.Item
        title={title}
        metaData={metaDataProps}
        action={
          talentNominationListItemFragment.submittedAt ? (
            <ReviewTalentNominationDialog
              talentNominationQuery={talentNominationListItemFragment}
            />
          ) : (
            <PreviewList.Link
              label={intl.formatMessage(
                {
                  defaultMessage: "Go to draft nomination for {eventName}",
                  id: "wtjCOv",
                  description:
                    "Accessibility text for preview link, points to draft nomination workflow",
                },
                { eventName: nominationEventName },
              )}
              href={paths.talentNomination(talentNominationListItemFragment.id)}
              icon={PencilSquareIcon}
            />
          )
        }
        headingAs={headingAs}
      ></PreviewList.Item>
    </>
  );
};

export default TalentNominationListItem;
