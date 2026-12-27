export const applicationPaths = {
  overview: "/overview",
  orders: "/orders",
  analytics: "/analytics",
  performance: "/performance",
  settings: "/settings",
  showcase: "/showcase",
} as const;
export type ApplicationRoute = keyof typeof applicationPaths;
export const applicationRoutes = Object.keys(applicationPaths) as ApplicationRoute[];

export interface ShellNavigationState {
  route: ApplicationRoute;
  sidebarVisible: boolean;
}

