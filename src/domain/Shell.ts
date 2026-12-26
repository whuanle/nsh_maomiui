export const applicationRoutes = ["overview", "orders", "analytics", "performance", "settings", "showcase"] as const;
export type ApplicationRoute = typeof applicationRoutes[number];

export interface ShellNavigationState {
  route: ApplicationRoute;
  sidebarVisible: boolean;
}

