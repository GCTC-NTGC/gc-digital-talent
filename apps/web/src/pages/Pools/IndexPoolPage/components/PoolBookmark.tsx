import BookmarkIconOutline from "@heroicons/react/24/outline/BookmarkIcon";
import BookmarkIconSolid from "@heroicons/react/24/solid/BookmarkIcon";
import { useIntl } from "react-intl";
import { useMutation } from "urql";

import type { FragmentType, LocalizedString } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import { IconButton } from "@gc-digital-talent/ui";

export const PoolBookmark_Fragment = graphql(/* GraphQL */ `
  fragment PoolBookmark on User {
    id
    poolBookmarks {
      id
    }
  }
`);

const TogglePoolUserBookmark_Mutation = graphql(/* GraphQL */ `
  mutation TogglePoolUserBookmark_Mutation($poolId: UUID!) {
    togglePoolUserBookmark(poolId: $poolId) {
      id
    }
  }
`);

interface PoolBookmarkProps {
  user: FragmentType<typeof PoolBookmark_Fragment>;
  poolId: string;
  poolName?: LocalizedString | null;
  size?: "sm" | "md" | "lg";
}

const PoolBookmark = ({
  user: userQuery,
  poolId,
  poolName,
  size = "md",
}: PoolBookmarkProps) => {
  const intl = useIntl();
  const user = getFragment(PoolBookmark_Fragment, userQuery);
  const [{ fetching: isUpdatingBookmark }, executeToggleBookmarkMutation] =
    useMutation(TogglePoolUserBookmark_Mutation);

  const isBookmarked = user.poolBookmarks?.find((pool) => pool?.id === poolId);

  const toggleBookmark = async () => {
    if (user.id && poolId) {
      await executeToggleBookmarkMutation({
        poolId,
      })
        .then((res) => {
          if (!res.data?.togglePoolUserBookmark?.id || res.error) {
            throw new Error();
          }

          if (!isBookmarked) {
            toast.success(
              intl.formatMessage({
                defaultMessage: "Process successfully bookmarked.",
                id: "lZ8lct",

                description:
                  "Alert displayed to the user when they mark a pool as bookmarked.",
              }),
            );
          } else {
            toast.success(
              intl.formatMessage({
                defaultMessage: "Process's bookmark removed successfully.",
                id: "g4F/WB",

                description:
                  "Alert displayed to the user when they un-mark a pool as bookmarked.",
              }),
            );
          }
        })
        .catch(() => {
          toast.error(
            intl.formatMessage({
              defaultMessage: "Error: failed to update a process's bookmark.",
              id: "mzgZQs",
              description:
                "Alert displayed to the user when failing to (un-)bookmark a pool.",
            }),
          );
        });
    }
  };

  return (
    <IconButton
      color={isBookmarked ? "secondary" : "black"}
      onClick={toggleBookmark}
      disabled={isUpdatingBookmark}
      icon={isBookmarked ? BookmarkIconSolid : BookmarkIconOutline}
      size={size}
      label={
        isBookmarked
          ? intl.formatMessage(
              {
                defaultMessage: "Remove your bookmark for {name}.",
                id: "4E/HVG",
                description: "Un-bookmarking button label for an object",
              },
              {
                name:
                  poolName?.localized ??
                  intl.formatMessage(commonMessages.notAvailable),
              },
            )
          : intl.formatMessage(
              {
                defaultMessage: "Bookmark {name} for yourself.",
                id: "+SbEuu",
                description: "Bookmarking button label for an object",
              },
              {
                name:
                  poolName?.localized ??
                  intl.formatMessage(commonMessages.notAvailable),
              },
            )
      }
    />
  );
};

export default PoolBookmark;
