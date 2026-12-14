import { useIntl } from "react-intl";

import {
  EmploymentCategory,
  getFragment,
  GovEmployeeType,
  GovPositionType,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import { PreviewList } from "@gc-digital-talent/ui";

import WorkExperienceDialog from "~/components/ExperienceDialog/WorkExperienceDialog";
import experienceMessages from "~/messages/experienceMessages";
import { useExperienceInfo } from "~/utils/experienceUtils";

import type { ExperienceItemProps } from "./types";

export const WorkExperienceItem_Fragment = graphql(/* GraphQL */ `
  fragment WorkExperienceItem on WorkExperience {
    ...WorkExperienceDialog
    id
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
    cafRank {
      label {
        localized
      }
    }
    cafForce {
      label {
        localized
      }
    }
    govPositionType {
      value
    }
    govEmploymentType {
      value
      label {
        localized
      }
    }
    classification {
      groupAndLevel
    }
    startDate
    endDate
    skills {
      id
    }
  }
`);

const WorkPreviewListItem = ({
  experienceQuery,
  index,
  listLength,
  editPath,
  showEdit,
  headingAs,
  renderAction,
  details,
}: ExperienceItemProps<FragmentType<typeof WorkExperienceItem_Fragment>>) => {
  const intl = useIntl();
  const experience = getFragment(WorkExperienceItem_Fragment, experienceQuery);
  const { typeMessage, date } = useExperienceInfo(experience);

  const isGovExperience =
    experience.employmentCategory?.value ===
    EmploymentCategory.GovernmentOfCanada;
  const isStudent =
    experience.govEmploymentType?.value === GovEmployeeType.Student;
  const isContractor =
    experience.govEmploymentType?.value === GovEmployeeType.Contractor;
  const isActing =
    isGovExperience &&
    experience.govPositionType?.value === GovPositionType.Acting;

  const classification =
    experience.classification?.groupAndLevel ??
    intl.formatMessage(commonMessages.notAvailable);

  const title =
    (isActing
      ? intl.formatMessage({
          defaultMessage: "Acting",
          id: "DylhBF",
          description: "Text when government position is acting",
        }) + " "
      : "") +
    (isGovExperience && !isStudent && !isContractor
      ? classification + intl.formatMessage(commonMessages.dividingColon)
      : "") +
    experience.role;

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
          <WorkExperienceDialog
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
      headingAs={headingAs}
      details={details}
      index={index}
      groupLength={listLength}
    >
      {isGovExperience && (
        <p>
          {intl.formatMessage(
            {
              defaultMessage:
                "{position} with {department}, Government of Canada",
              id: "3EA8GO",
              description:
                "Text about an experience with the government of Canada",
            },
            {
              position:
                experience.govEmploymentType?.label?.localized ??
                intl.formatMessage(commonMessages.notAvailable),
              department:
                experience.department?.name?.localized ??
                intl.formatMessage(commonMessages.notAvailable),
            },
          )}
        </p>
      )}
      {experience.employmentCategory?.value ===
        EmploymentCategory.CanadianArmedForces && (
        <p>
          {intl.formatMessage(experienceMessages.workWith, {
            role:
              experience.cafRank?.label?.localized ??
              intl.formatMessage(commonMessages.notAvailable),
            group:
              experience.cafForce?.label?.localized ??
              intl.formatMessage(commonMessages.notAvailable),
          })}
        </p>
      )}
    </PreviewList.Item>
  );
};

export default WorkPreviewListItem;
