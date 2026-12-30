import { useIntl } from "react-intl";

import {
  getFragment,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { PreviewList } from "@gc-digital-talent/ui";

import AwardExperienceDialog from "~/components/ExperienceDialog/AwardExperienceDialog";
import experienceMessages from "~/messages/experienceMessages";
import { useExperienceInfo } from "~/utils/experienceUtils";

import type { ExperienceItemProps } from "./types";

export const AwardExperienceItem_Fragment = graphql(/* GraphQL */ `
  fragment AwardExperienceItem on AwardExperience {
    ...AwardExperienceDialog
    id
    title
    issuedBy
    awardedDate
    relatedExperience {
      ... on PersonalExperience {
        title
        organization
      }
      ... on CommunityExperience {
        title
        organization
      }
      ... on EducationExperience {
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
      }
      ... on WorkExperience {
        role
        organization
        employmentCategory {
          value
        }
        department {
          name {
            localized
          }
        }
        cafForce {
          label {
            localized
          }
        }
      }
    }
    skills {
      id
    }
  }
`);

const AwardPreviewListItem = ({
  experienceQuery,
  index,
  listLength,
  editPath,
  showEdit,
  headingAs,
  renderAction,
  renderTimelineAction,
  details,
}: ExperienceItemProps<FragmentType<typeof AwardExperienceItem_Fragment>>) => {
  const intl = useIntl();
  const experience = getFragment(AwardExperienceItem_Fragment, experienceQuery);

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
          <AwardExperienceDialog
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
      <p>{experience.issuedBy}</p>
    </PreviewList.Item>
  );
};

export default AwardPreviewListItem;
