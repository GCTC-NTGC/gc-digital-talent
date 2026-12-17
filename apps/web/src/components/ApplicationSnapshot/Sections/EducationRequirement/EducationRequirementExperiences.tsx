import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";

import GroupedExperiencePreviewList from "../../../ExperienceListCard/GroupedExperiencePreviewList";

export const EducationRequirementExperiences_Fragment = graphql(/** GraphQL */ `
  fragment EducationRequirementExperiences on Experience {
    id
    ...GroupedExperiencePreviewList
  }
`);

interface EducationRequirementExperiencesProps {
  experiencesQuery: FragmentType<
    typeof EducationRequirementExperiences_Fragment
  >[];
}

const EducationRequirementExperiences = ({
  experiencesQuery,
}: EducationRequirementExperiencesProps) => {
  const experiences = getFragment(
    EducationRequirementExperiences_Fragment,
    experiencesQuery,
  );

  return (
    <GroupedExperiencePreviewList
      experiencesQuery={experiences}
      showEdit={false}
    />
  );
};

export default EducationRequirementExperiences;
