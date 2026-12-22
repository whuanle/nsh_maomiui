export type ApplicationRoute = "overview" | "orders" | "analytics" | "settings" | "showcase";

export interface ShellNavigationState {
  route: ApplicationRoute;
  sidebarVisible: boolean;
}

