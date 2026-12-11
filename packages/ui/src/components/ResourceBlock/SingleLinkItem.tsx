import ArrowLongRightIcon from "@heroicons/react/16/solid/ArrowLongRightIcon";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";

import { commonMessages } from "@gc-digital-talent/i18n";

import type { HeadingRank } from "../Heading";
import type { LinkProps } from "../Link";
import Link from "../Link";
import type { BaseItemProps } from "./BaseItem";
import BaseItem from "./BaseItem";

interface WrapperProps {
  as?: HeadingRank;
  children: ReactNode;
}

const Wrapper = ({ as, children }: WrapperProps) => {
  if (!as) return <>{children}</>;

  const Heading = as;
  return <Heading className="text-base">{children}</Heading>;
};

interface SingleLinkItemProps {
  title: string;
  as?: HeadingRank;
  href: LinkProps["href"];
  description: BaseItemProps["content"];
  state?: BaseItemProps["state"];
  external?: boolean;
}

const SingleLinkItem = ({
  title,
  href,
  description,
  state,
  as,
  external,
}: SingleLinkItemProps) => {
  const intl = useIntl();
  let combinedLabel;
  switch (state) {
    case "incomplete":
      combinedLabel = `${title} (${intl.formatMessage(commonMessages.incomplete)})`;
      break;
    case "complete":
      combinedLabel = `${title} (${intl.formatMessage(commonMessages.complete)})`;
      break;
    default:
      combinedLabel = title;
  }
  return (
    <BaseItem
      title={
        <Wrapper as={as}>
          <Link
            href={href}
            color="black"
            className="font-bold"
            utilityIcon={ArrowLongRightIcon}
            aria-label={combinedLabel}
            external={external}
          >
            {title}
          </Link>
        </Wrapper>
      }
      content={
        <p className="text-sm text-gray-600 dark:text-gray-200">
          {description}
        </p>
      }
      state={state}
    />
  );
};

export default SingleLinkItem;
