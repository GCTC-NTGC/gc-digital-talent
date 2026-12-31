import { useIntl } from "react-intl";

import {
  getFragment,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { PreviewList } from "@gc-digital-talent/ui";

import EducationExperienceDialog from "~/components/ExperienceDialog/EducationExperienceDialog";
import experienceMessages from "~/messages/experienceMessages";
import { useExperienceInfo } from "~/utils/experienceUtils";

import type { ExperienceItemProps } from "./types";

export const EducationExperienceItem_Fragment = graphql(/* GraphQL */ `
  fragment EducationExperienceItem on EducationExperience {
    ...EducationExperienceDialog
    id
    educationType {
      value
      label {
        localized
      }
    }
    areaOfStudy
    institution
    otherEducationType
    degreeType {
      label {
        localized
      }
    }
    fellowshipType {
      value
      label {
        localized
      }
    }
    otherFellowshipType
    licenseOrAccreditation
    certification
    startDate
    endDate
    prospectiveEndDate
    skills {
      id
    }
  }
`);

const EducationPreviewListItem = ({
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
  FragmentType<typeof EducationExperienceItem_Fragment>
>) => {
  const intl = useIntl();
  const experience = getFragment(
    EducationExperienceItem_Fragment,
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
          <EducationExperienceDialog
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
    />
  );
};

export default EducationPreviewListItem;
