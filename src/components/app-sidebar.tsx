'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  GitBranch,
  Mail,
  Kanban,
  BookOpen,
  Settings,
  LogOut,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import { useSession, signOut } from '@/lib/auth-client';
import { useDedupStore } from '@/lib/store/dedup-store';
import { LogoMark } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';

/* ---------- Nav items ---------- */

const navItems = [
  { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { title: 'Resumes', href: '/resumes', icon: FileText },
  { title: 'Lineage', href: '/lineage', icon: GitBranch },
  { title: 'Cover Letters', href: '/cover-letters', icon: Mail },
  { title: 'Applications', href: '/applications', icon: Kanban },
  { title: 'Experience Bank', href: '/bank', icon: BookOpen },
  { title: 'Settings', href: '/settings', icon: Settings },
];

/* ---------- Auto-collapse on /editor ---------- */

function SidebarAutoCollapse() {
  const pathname = usePathname();
  const { setOpen } = useSidebar();

  React.useEffect(() => {
    if (pathname.startsWith('/editor')) {
      setOpen(false);
    }
  }, [pathname, setOpen]);

  return null;
}

/* ---------- Sidebar Collapse Toggle ---------- */

function SidebarCollapseToggle() {
  const { open, toggleSidebar } = useSidebar();

  return (
    <button
      onClick={toggleSidebar}
      aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}
      className="absolute -right-3 top-1/2 z-30 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm transition-colors hover:bg-muted hover:text-foreground sm:flex"
    >
      {open ? (
        <ChevronLeft className="h-3.5 w-3.5" />
      ) : (
        <ChevronRight className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

/* ---------- AppSidebar ---------- */

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();

  const user = session?.user;
  const userName = user?.name ?? 'User';
  const userEmail = user?.email ?? '';
  const userImage = user?.image ?? undefined;
  const initials = userName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const duplicateCount = useDedupStore((s) => s.duplicateCount);

  // Scan for duplicates once on mount
  React.useEffect(() => {
    useDedupStore.getState().scanForDuplicates();
  }, []);

  const handleLogout = async () => {
    await signOut();
    router.push('/auth');
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarAutoCollapse />

      {/* ---------- Header: Logo ---------- */}
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href="/dashboard" />}
              tooltip="ResumeForge"
            >
              <div className="flex aspect-square size-8 items-center justify-center">
                <LogoMark className="size-5" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">ResumeForge</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* ---------- Content: Nav items ---------- */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive =
                  item.href === '/dashboard'
                    ? pathname === '/dashboard'
                    : pathname.startsWith(item.href);

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      render={<Link href={item.href} />}
                      isActive={isActive}
                      tooltip={item.title}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                    {item.href === '/bank' && duplicateCount > 0 && (
                      <SidebarMenuBadge className="bg-amber-500 text-white">
                        {duplicateCount}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* ---------- Footer: User + Theme toggle ---------- */}
      <SidebarFooter>
        <SidebarMenu>
          {/* User avatar with dropdown */}
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size="lg"
                    tooltip={userName}
                    className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
                  />
                }
              >
                <Avatar className="h-8 w-8 rounded-lg">
                  {userImage && <AvatarImage src={userImage} alt={userName} />}
                  <AvatarFallback className="rounded-lg text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{userName}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {userEmail}
                  </span>
                </div>
                <ChevronsUpDown className="ml-auto size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="end"
                sideOffset={4}
                className="w-56"
              >
                <DropdownMenuItem
                  onClick={() => router.push('/settings')}
                  className="cursor-pointer"
                >
                  <Settings />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-destructive focus:text-destructive cursor-pointer"
                >
                  <LogOut />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>

          {/* Theme toggle */}
          <SidebarMenuItem>
            <ThemeToggle className="w-full justify-start gap-2 [&_svg]:size-4" />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarCollapseToggle />
    </Sidebar>
  );
}
