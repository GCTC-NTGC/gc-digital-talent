import NewspaperIcon from "@heroicons/react/24/outline/NewspaperIcon";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";

import { getLocale } from "@gc-digital-talent/i18n";
import { CardFlat, Container, Heading } from "@gc-digital-talent/ui";

import useRoutes from "~/hooks/useRoutes";
import pageTitles from "~/messages/pageTitles";
import { wrapAbbr } from "~/utils/nameUtils";

const About = () => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const paths = useRoutes();

  return (
    <div className="relative z-[2] -mt-[3%] bg-linear-120 from-primary via-success to-warning">
      <Container className="relative pt-24 pb-18 text-black xs:pt-36 xs:pb-24 sm:pt-48 sm:pb-36">
        <Heading rank="h2" icon={NewspaperIcon} className="mt-0">
          {intl.formatMessage({
            defaultMessage: "Learn more",
            id: "87FqAO",
            description: "Heading for the about section of the homepage",
          })}
        </Heading>
        <div className="grid gap-12 pt-12 xs:gap-18 sm:grid-cols-3">
          <CardFlat
            color="black"
            title={intl.formatMessage({
              defaultMessage: "Office of the Chief Information Officer",
              id: "i9cA5V",
              description:
                "Title for the Office of the Chief Information Officer",
            })}
            links={[
              {
                external: true,
                mode: "solid",
                href:
                  locale === "en"
                    ? "https://www.canada.ca/en/treasury-board-secretariat/corporate/organization.html#ocio"
                    : "https://www.canada.ca/fr/secretariat-conseil-tresor/organisation/organisation.html#org5",
                label: intl.formatMessage({
                  defaultMessage:
                    "Learn more<hidden> about the Office of the Chief Information Officer</hidden>",
                  id: "NjHXGh",
                  description:
                    "Link text for the Office of the Chief Information Officer",
                }),
              },
            ]}
          >
            <p>
              {intl.formatMessage(
                {
                  defaultMessage:
                    "<abbreviation>GC</abbreviation> Digital Talent is only one of the many initiatives being led by the Office of the Chief Information Officer of Canada (OCIO). Learn more about OCIO's role in the Government of Canada.",
                  id: "AFE4wk",
                  description:
                    "Description of the Office of the Chief Information Officer",
                },
                {
                  abbreviation: (text: React.ReactNode) => wrapAbbr(text, intl),
                },
              )}
            </p>
          </CardFlat>
          <CardFlat
            color="black"
            title={intl.formatMessage(
              pageTitles.primeMinistersInnovationFellowsProgram,
            )}
            links={[
              {
                mode: "solid",
                href: paths.primeMinistersInnovationFellowsProgram(),
                label: intl.formatMessage({
                  defaultMessage:
                    "Learn more<hidden> about the Prime Minister's Innovation Fellows Program</hidden>",
                  id: "tHDh3q",
                  description:
                    "Link text to the Prime Minister's Innovation Fellows Program",
                }),
              },
            ]}
          >
            <p className="mb-3">
              {intl.formatMessage({
                defaultMessage:
                  "The Prime Minister's Innovation Fellows Program is an opportunity to put specialized expertise to work in service of Canada.",
                id: "+Pfuv4",
                description: "Paragraph 1, information on how it works",
              })}
            </p>
            <p>
              {intl.formatMessage({
                defaultMessage:
                  "The program brings experts from industry, academia, and the broader innovation ecosystem into government for targeted, time-limited assignments. Working alongside public servants, fellows bring specialized expertise to complex challenges, advance important initiatives, and help turn priorities into results.",
                id: "MVxuDn",
                description: "Paragraph 2, information on how it works",
              })}
            </p>
          </CardFlat>
          <CardFlat
            color="black"
            title={intl.formatMessage({
              defaultMessage: "From concept to code",
              id: "kHypfJ",
              description: "Title for how the platform was created",
            })}
            links={[
              {
                href: paths.tcReport(),
                external: true,
                mode: "solid",
                label: intl.formatMessage({
                  defaultMessage:
                    "Learn more<hidden> about how the platform was created</hidden>",
                  id: "jDv8lx",
                  description:
                    "Link text to learn more about the platform creation",
                }),
              },
            ]}
          >
            <p>
              {intl.formatMessage(
                {
                  defaultMessage:
                    "Curious about how the <abbreviation>GC</abbreviation> Digital Talent platform was developed? Want to learn more about the ideas, designs, and philosophy going on behind the scenes? Check out the path from Talent Cloud's experimental pilot to today's full-scale platform.",
                  id: "bKRX6C",
                  description: "Description of how the platform was created.",
                },
                {
                  abbreviation: (text: ReactNode) => wrapAbbr(text, intl),
                },
              )}
            </p>
          </CardFlat>
        </div>
      </Container>
    </div>
  );
};

// Export the component
export default About;
