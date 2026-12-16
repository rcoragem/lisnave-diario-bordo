"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenText,
  CalendarDays,
  ClipboardList,
  HardHat,
  History,
  ListChecks,
  ShieldCheck,
  Tags,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { NavUser } from "./nav-user";

const navMain = [
  { title: "Lista", href: "/", icon: ListChecks },
  { title: "Calendário", href: "/calendar", icon: CalendarDays },
];

const navRegistos = [
  { title: "Oportunidades de Melhoria", href: "/registos/melhorias", icon: ClipboardList },
  { title: "Recomendações de Segurança", href: "/registos/seguranca", icon: HardHat },
];

const navManage = [{ title: "Types", href: "/types", icon: Tags }];

const navAdmin = [{ title: "Utilizadores", href: "/admin", icon: ShieldCheck }];

const navSuperadmin = [{ title: "Auditoria", href: "/admin/auditoria", icon: History }];

export function AppSidebar({
  isAdmin,
  isSuperadmin,
  email,
  role,
}: {
  isAdmin: boolean;
  isSuperadmin: boolean;
  email: string;
  role: string;
}) {
  const pathname = usePathname();

  function renderGroup(label: string, items: typeof navMain) {
    return (
      <SidebarGroup>
        <SidebarGroupLabel>{label}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {items.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.href}
                  tooltip={item.title}
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/">
                <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <BookOpenText className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">Diário do Técnico</span>
                  <span className="truncate text-xs text-muted-foreground">Lisnave</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {renderGroup("Registos", navMain)}
        {renderGroup("QAS", navRegistos)}
        {renderGroup("Gestão", navManage)}
        {isAdmin ? renderGroup("Admin", navAdmin) : null}
        {isSuperadmin ? renderGroup("Superadmin", navSuperadmin) : null}
      </SidebarContent>
      <SidebarFooter>
        <NavUser email={email} role={role} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
