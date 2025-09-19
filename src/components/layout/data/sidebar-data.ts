import { IconLayoutDashboard, IconShieldLock } from "@tabler/icons-react";
import {
  Command,
  Users,
  Calendar,
  Shield,
  Activity,
  UserCog,
  Settings,
} from "lucide-react";

import { IconPalette, IconTool, IconLock } from "@tabler/icons-react";
import { type SidebarData } from "../types";

export const sidebarData: SidebarData = {
  user: {
    name: "Nithin Kumar K",
    firstName: "Nithin",
    lastName: "Kumar K",
    email: "nithinkumark6364@gmail.com",
    avatar: "/avatars/shadcn.jpg",
  },
  teams: [
    {
      name: "HealthCare DMS",
      logo: Command,
      plan: "Healthcare Management",
    },
  ],
  navGroups: [
    {
      title: "Features",
      items: [
        {
          title: "Dashboard",
          url: "/",
          icon: IconLayoutDashboard,
        },
        {
          title: "Patients",
          url: "/patients",
          icon: Users,
        },
        {
          title: "Appointments",
          url: "/appointments",
          icon: Calendar,
        },
        {
          title: "Users",
          url: "/users",
          icon: UserCog,
        },
        {
          title: "My Activity",
          url: "/my-activity",
          icon: Activity,
        },
        {
          title: "Audit Logs",
          url: "/audit-logs",
          icon: Shield,
        },
        {
          title: "Settings",
          icon: Settings,
          items: [
            {
              title: "Account",
              url: "/settings/account",
              icon: IconTool,
            },
            {
              title: "Appearance",
              url: "/settings/appearance",
              icon: IconPalette,
            },
            {
              title: "Security",
              url: "/settings/security",
              icon: IconLock,
            },
            {
              title: "2-FA Authentication",
              url: "/settings/two-factor-authentication",
              icon: IconShieldLock,
            },
          ],
        },
      ],
    },
  ],
};
