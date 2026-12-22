import { useIntl } from "react-intl";

import {
  getFragment,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { PreviewList } from "@gc-digital-talent/ui";

import CommunityExperienceDialog from "~/components/ExperienceDialog/CommunityExperienceDialog";
import experienceMessages from "~/messages/experienceMessages";
import { useExperienceInfo } from "~/utils/experienceUtils";

import type { ExperienceItemProps } from "./types";

export const CommunityExperienceItem_Fragment = graphql(/* GraphQL */ `
  fragment CommunityExperienceItem on CommunityExperience {
    ...CommunityExperienceDialog
    id
    title
    organization
    startDate
    endDate
    skills {
      id
    }
  }
`);

const CommunityPreviewListItem = ({
  experienceQuery,
  index,
  listLength,
  editPath,
  showEdit,
  headingAs,
  renderAction,
  renderTimelineAction,
  details,
}: ExperienceItemProps<
  FragmentType<typeof CommunityExperienceItem_Fragment>
>) => {
  const intl = useIntl();
  const experience = getFragment(
    CommunityExperienceItem_Fragment,
    experienceQuery,
  );

  const { title, typeMessage, date } = useExperienceInfo(experience);

  return (
    <PreviewList.Item
      key={experience.id}
      title={title}
      metaData={[
        {
          key: `${experience.id}-type`,
          type: "text",
          children: typeMessage,
        },
        {
          key: `${experience.id}-date`,
          type: "text",
          children: date,
        },
        {
          key: `${experience.id}-skillCount`,
          type: "text",
          children: intl.formatMessage(experienceMessages.skillCount, {
            count: experience?.skills?.length,
          }),
        },
      ]}
      action={
        renderAction ? (
          renderAction(title)
        ) : (
          <CommunityExperienceDialog
            experienceQuery={experience}
            trigger={
              <PreviewList.Button
                label={intl.formatMessage(experienceMessages.showDetails, {
                  experienceName: title,
                })}
              />
            }
            editPath={editPath}
            showEdit={showEdit}
          />
        )
      }
      mode="experience"
      timelineAction={renderTimelineAction?.(title)}
      headingAs={headingAs}
      details={details}
      index={index}
      groupLength={listLength}
    >
      <p>{experience.organization}</p>
    </PreviewList.Item>
  );
};

export default CommunityPreviewListItem;
