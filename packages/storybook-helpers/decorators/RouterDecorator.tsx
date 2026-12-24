import type { Decorator } from "@storybook/react-vite";
import type { JSX } from "react";
import {
  createMemoryRouter,
  RouterProvider,
  type LoaderFunction,
} from "react-router";

interface DefaultPath {
  path: string;
  initialEntries: string[];
}

const createRouter = (
  story: JSX.Element,
  defaultPath?: DefaultPath,
  loader?: LoaderFunction,
) =>
  createMemoryRouter(
    [
      {
        /**
         * Use any route and just pass it the current story
         */
        path: defaultPath ? defaultPath.path : "/*",
        element: story,
        loader,
        HydrateFallback: () => null,
      },
    ],
    defaultPath
      ? {
          initialEntries: defaultPath.initialEntries,
          initialIndex: 0,
        }
      : undefined,
  );

const RouterDecorator: Decorator = (Story, context) => {
  const {
    defaultPath,
    loader,
  }: { defaultPath?: DefaultPath; loader?: LoaderFunction } =
    context.parameters;
  const router = createRouter(<Story />, defaultPath, loader);
  return <RouterProvider router={router} />;
};

export default RouterDecorator;
