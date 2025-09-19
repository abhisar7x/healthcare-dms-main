import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import { NavGroup } from "@/components/layout/nav-group";
import { NavUser } from "@/components/layout/nav-user";
import { TeamSwitcher } from "@/components/layout/team-switcher";
import { useAuth } from "@/stores/authStore";
import { useRoleAccess } from "@/components/auth/protected-route";
import { sidebarData } from "./data/sidebar-data";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const auth = useAuth();
  const roleAccess = useRoleAccess();

  // Use authenticated user data or fallback to default
  const userData = auth.user
    ? {
        name: `${auth.user.first_name} ${auth.user.last_name}`,
        firstName: auth.user.first_name,
        lastName: auth.user.last_name,
        email: auth.user.email,
        avatar: sidebarData.user.avatar, // Keep default avatar for now
      }
    : sidebarData.user;

  // Filter navigation items based on user role
  const filteredNavGroups = sidebarData.navGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      // Always show Dashboard
      if (item.url === "/") return true;

      // Show Patients for all authenticated users
      if (item.url === "/patients") return roleAccess.canViewPatients;

      // Show Appointments for all authenticated users
      if (item.url === "/appointments") return true;

      // Show Users only for admins
      if (item.url === "/users") return roleAccess.isAdmin;

      // Show My Activity only for doctors
      if (item.url === "/my-activity") return roleAccess.isDoctor;

      // Show Audit Logs only for admins
      if (item.url === "/audit-logs") return roleAccess.canViewAuditLogs;

      // Show other items by default (like Clerk auth)
      return true;
    }),
  }));

  return (
    <Sidebar collapsible="icon" variant="floating" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={sidebarData.teams} />
      </SidebarHeader>
      <SidebarContent>
        {filteredNavGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
