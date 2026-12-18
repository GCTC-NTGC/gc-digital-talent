import { useIntl } from "react-intl";
import { Fragment } from "react/jsx-runtime";

import {
  getFragment,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { groupBy } from "@gc-digital-talent/helpers";
import { CardSeparator, PreviewList } from "@gc-digital-talent/ui";

import useRoutes from "~/hooks/useRoutes";
import {
  compareByDate,
  getExperienceOrganization,
  isAwardExperience,
  isCommunityExperience,
  isEducationExperience,
  isPersonalExperience,
  isWorkExperience,
} from "~/utils/experienceUtils";

import AwardPreviewListItem from "./AwardPreviewListItem";
import CommunityPreviewListItem from "./CommunityPreviewListItem";
import EducationPreviewListItem from "./EducationPreviewListItem";
import PersonalPreviewListItem from "./PersonalPreviewListItem";
import WorkPreviewListItem from "./WorkPreviewListItem";

export const GroupedExperiencePreviewList_Fragment = graphql(/* GraphQL */ `
  fragment GroupedExperiencePreviewList on Experience {
    id
    ... on AwardExperience {
      issuedBy
      ...AwardExperienceItem
    }
    ... on PersonalExperience {
      organization
      ...PersonalExperienceItem
    }
    ... on CommunityExperience {
      organization
      ...CommunityExperienceItem
    }
    ... on EducationExperience {
      institution
      ...EducationExperienceItem
    }
    ... on WorkExperience {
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
      ...WorkExperienceItem
    }
  }
`);

interface GroupedExperiencePreviewListProps {
  experiencesQuery: FragmentType<
    typeof GroupedExperiencePreviewList_Fragment
  >[];
  applicationId?: string;
  showEdit?: boolean;
}

const GroupedExperiencePreviewList = ({
  experiencesQuery,
  applicationId,
  showEdit,
}: GroupedExperiencePreviewListProps) => {
  const intl = useIntl();
  const paths = useRoutes();

  const experiences = getFragment(
    GroupedExperiencePreviewList_Fragment,
    experiencesQuery,
  );

  const sortedExperiences = experiences?.toSorted(compareByDate) ?? [];
  const groupedExperiences = groupBy(sortedExperiences, (exp) =>
    getExperienceOrganization(exp, intl),
  );

  return Object.keys(groupedExperiences).map((organization, index) => (
    <Fragment key={organization}>
      {index > 0 && <CardSeparator space="sm" />}
      <p className="mb-6 font-bold">{organization}</p>
      <PreviewList.Root>
        {groupedExperiences[organization].flatMap((experience, i) => {
          if (isAwardExperience(experience)) {
            return (
              <AwardPreviewListItem
                key={experience.id}
                experienceQuery={experience}
                index={i}
                listLength={groupedExperiences[organization].length}
                editPath={paths.editExperience(experience.id, {
                  applicationId,
                })}
                showEdit={showEdit}
              />
            );
          } else if (isCommunityExperience(experience)) {
            return (
              <CommunityPreviewListItem
                key={experience.id}
                experienceQuery={experience}
                index={i}
                listLength={groupedExperiences[organization].length}
                editPath={paths.editExperience(experience.id, {
                  applicationId,
                })}
                showEdit={showEdit}
              />
            );
          } else if (isEducationExperience(experience)) {
            return (
              <EducationPreviewListItem
                key={experience.id}
                experienceQuery={experience}
                index={i}
                listLength={groupedExperiences[organization].length}
                editPath={paths.editExperience(experience.id, {
                  applicationId,
                })}
                showEdit={showEdit}
              />
            );
          } else if (isPersonalExperience(experience)) {
            return (
              <PersonalPreviewListItem
                key={experience.id}
                experienceQuery={experience}
                index={i}
                listLength={groupedExperiences[organization].length}
                editPath={paths.editExperience(experience.id, {
                  applicationId,
                })}
                showEdit={showEdit}
              />
            );
          } else if (isWorkExperience(experience)) {
            return (
              <WorkPreviewListItem
                key={experience.id}
                experienceQuery={experience}
                index={i}
                listLength={groupedExperiences[organization].length}
                editPath={paths.editExperience(experience.id, {
                  applicationId,
                })}
                showEdit={showEdit}
              />
            );
          }
          return [];
        })}
      </PreviewList.Root>
    </Fragment>
  ));
};

export default GroupedExperiencePreviewList;
