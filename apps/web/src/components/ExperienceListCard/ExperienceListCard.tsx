import { useIntl } from "react-intl";
import PlusCircleIcon from "@heroicons/react/24/solid/PlusCircleIcon";
import BriefcaseIcon from "@heroicons/react/24/outline/BriefcaseIcon";
import BookmarkSquareIcon from "@heroicons/react/24/outline/BookmarkSquareIcon";
import LightBulbIcon from "@heroicons/react/24/outline/LightBulbIcon";
import StarIcon from "@heroicons/react/24/outline/StarIcon";
import UserGroupIcon from "@heroicons/react/24/outline/UserGroupIcon";
import MapIcon from "@heroicons/react/24/outline/MapIcon";

import {
  Button,
  Card,
  CardSeparator,
  Heading,
  Link,
  Notice,
  type IconType,
} from "@gc-digital-talent/ui";
import {
  getFragment,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";

import type { ExperienceType } from "~/types/experience";
import experienceMessages from "~/messages/experienceMessages";
import useRoutes from "~/hooks/useRoutes";
import {
  isAwardExperience,
  isCommunityExperience,
  isEducationExperience,
  isPersonalExperience,
  isWorkExperience,
  type SimpleAnyExperience,
} from "~/utils/experienceUtils";

import AddExperienceDialog from "../ExperienceDialog/AddExperienceDialog";
import GroupedExperiencePreviewList from "./GroupedExperiencePreviewList";

export const ExperienceListCard_Fragment = graphql(/* GraphQL */ `
  fragment ExperienceListCard on Experience {
    ...GroupedExperiencePreviewList
  }
`);

type ExperienceTypeOrTimeline = ExperienceType | "timeline";

interface TypeDetails {
  title: string;
  description: string;
  addLink: string | null;
  addText: string;
  Icon: IconType;
  nullText: string;
  filterFunction: (e: SimpleAnyExperience) => boolean;
}

interface ExperienceListCardProps {
  type: ExperienceTypeOrTimeline;
  experiencesQuery: FragmentType<typeof ExperienceListCard_Fragment>[];
  applicationId?: string;
  showEdit?: boolean;
}

const ExperienceListCard = ({
  type,
  experiencesQuery,
  applicationId,
  showEdit = true,
}: ExperienceListCardProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const experiences = getFragment(
    ExperienceListCard_Fragment,
    experiencesQuery,
  );

  const typeData: Record<ExperienceTypeOrTimeline, TypeDetails> = {
    ["award"]: {
      title: intl.formatMessage(experienceMessages.award),
      description: intl.formatMessage(experienceMessages.awardDescription),
      addLink: paths.createExperienceType("award", { applicationId }),
      addText: intl.formatMessage(experienceMessages.addAward),
      Icon: StarIcon,
      nullText: intl.formatMessage(experienceMessages.nullAward),
      filterFunction: isAwardExperience,
    },
    ["community"]: {
      title: intl.formatMessage(experienceMessages.community),
      description: intl.formatMessage(experienceMessages.communityDescription),
      addLink: paths.createExperienceType("community", { applicationId }),
      addText: intl.formatMessage(experienceMessages.addCommunity),
      Icon: UserGroupIcon,
      nullText: intl.formatMessage(experienceMessages.nullCommunity),
      filterFunction: isCommunityExperience,
    },
    ["education"]: {
      title: intl.formatMessage(experienceMessages.education),
      description: intl.formatMessage(experienceMessages.educationDescription),
      addLink: paths.createExperienceType("education", { applicationId }),
      addText: intl.formatMessage(experienceMessages.addEducation),
      Icon: BookmarkSquareIcon,
      nullText: intl.formatMessage(experienceMessages.nullEducation),
      filterFunction: isEducationExperience,
    },
    ["personal"]: {
      title: intl.formatMessage(experienceMessages.personal),
      description: intl.formatMessage(experienceMessages.personalDescription),
      addLink: paths.createExperienceType("personal", { applicationId }),
      addText: intl.formatMessage(experienceMessages.addPersonal),
      Icon: LightBulbIcon,
      nullText: intl.formatMessage(experienceMessages.nullPersonal),
      filterFunction: isPersonalExperience,
    },
    ["work"]: {
      title: intl.formatMessage(experienceMessages.work),
      description: intl.formatMessage(experienceMessages.workDescription),
      addLink: paths.createExperienceType("work", { applicationId }),
      addText: intl.formatMessage(experienceMessages.addWork),
      Icon: BriefcaseIcon,
      nullText: intl.formatMessage(experienceMessages.nullWork),
      filterFunction: isWorkExperience,
    },
    ["timeline"]: {
      title: intl.formatMessage(experienceMessages.timeline),
      description: intl.formatMessage(experienceMessages.timelineDescription),
      addLink: null,
      addText: intl.formatMessage(experienceMessages.addExperience),
      Icon: MapIcon,
      nullText: intl.formatMessage(experienceMessages.nullTimeline),
      filterFunction: () => true,
    },
  };
  const {
    title,
    description,
    addLink,
    addText,
    Icon,
    nullText,
    filterFunction,
  } = typeData[type];

  const filteredExperiences = experiences?.filter(filterFunction) ?? [];

  return (
    <Card space="md" className="relative">
      <div className="absolute top-0 right-0 z-4 h-15 w-15 bg-[#EEF1F9] drop-shadow-[1rem_-10px_5px_#EEF1F9] lg:h-16 lg:w-16 dark:bg-gray-700 dark:drop-shadow-[1rem_-10px_5px_var(--gcdt-color-gray-700)]">
        <div
          id="corner-shape"
          className="absolute top-0 right-0 h-full w-full bg-white [clip-path:polygon(25%_12.5%,25%_12.5%,24.836%_10.472%,24.363%_8.549%,23.605%_6.756%,22.588%_5.118%,21.339%_3.661%,19.882%_2.412%,18.244%_1.395%,16.451%_0.637%,14.528%_0.164%,12.5%_0%,0%_0%,0%_100%,50%_100%,100%_100%,100%_87.5%,100%_87.5%,99.836%_85.472%,99.363%_83.549%,98.605%_81.756%,97.588%_80.118%,96.339%_78.661%,94.882%_77.412%,93.244%_76.395%,91.451%_75.637%,89.528%_75.164%,87.5%_75%,66.667%_75%,66.667%_75%,59.908%_74.455%,53.497%_72.876%,47.518%_70.349%,42.059%_66.961%,37.204%_62.796%,33.039%_57.941%,29.651%_52.482%,27.124%_46.503%,25.545%_40.092%,25%_33.333%,25%_12.5%)] dark:bg-gray-600"
        ></div>
        <div className="absolute top-0 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md dark:bg-gray-600">
          <Icon
            aria-hidden="true"
            focusable="false"
            className="absolute top-[0.2.5em] right-[0.2.5rem] h-6 w-6 text-secondary-600 dark:text-secondary"
          />
        </div>
      </div>
      <Heading
        rank="h3"
        size="h6"
        className="mt-0 font-bold text-gray-700 dark:text-gray-100"
      >
        {title}
      </Heading>
      <p className="relative z-5 mb-4.5 text-gray-500 dark:text-gray-200">
        {description}
      </p>
      {showEdit &&
        (addLink ? (
          <Link href={addLink} icon={PlusCircleIcon} className="font-bold">
            {addText}
          </Link>
        ) : (
          <AddExperienceDialog
            trigger={
              <Button color="primary" icon={PlusCircleIcon} mode="inline">
                {addText}
              </Button>
            }
            applicationId={applicationId}
          />
        ))}
      <CardSeparator space="sm" />
      {Object.keys(filteredExperiences).length > 0 ? (
        <GroupedExperiencePreviewList
          experiencesQuery={filteredExperiences}
          applicationId={applicationId}
          showEdit={showEdit}
        />
      ) : (
        <Notice.Root>
          <Notice.Content>
            <p className="text-center">{nullText}</p>
          </Notice.Content>
        </Notice.Root>
      )}
    </Card>
  );
};
export default ExperienceListCard;
