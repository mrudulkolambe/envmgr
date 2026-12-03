'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { History, Layers, Settings } from 'lucide-react';
import { EnvMgrLogo } from '@/components/EnvMgrLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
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
} from '@/components/ui/sidebar';

interface ProjectSidebarProps {
  projectId: string;
  projectName?: string;
}

export function ProjectSidebar({ projectId, projectName }: ProjectSidebarProps) {
  const pathname = usePathname();
  const base = `/dashboard/projects/${projectId}`;

  return (
    <Sidebar>
      <SidebarHeader className="h-14 border-b px-4 flex-row items-center justify-start">
        <Link href="/dashboard" className="flex items-center">
          <EnvMgrLogo className="h-5 w-auto text-primary" />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{projectName || 'Project'}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={pathname === base || pathname.startsWith(`${base}/environments`)}
                  render={
                    <Link href={base}>
                      <Layers className="h-4 w-4" />
                      <span>Environments</span>
                    </Link>
                  }
                />
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={pathname === `${base}/audit-logs`}
                  render={
                    <Link href={`${base}/audit-logs`}>
                      <History className="h-4 w-4" />
                      <span>Audit Logs</span>
                    </Link>
                  }
                />
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={pathname === `${base}/settings`}
                  render={
                    <Link href={`${base}/settings`}>
                      <Settings className="h-4 w-4" />
                      <span>Settings</span>
                    </Link>
                  }
                />
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t p-3">
        <ThemeToggle />
      </SidebarFooter>
    </Sidebar>
  );
}
