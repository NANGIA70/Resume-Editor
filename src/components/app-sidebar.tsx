'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Kanban,
  BookOpen,
  Settings,
  LogOut,
  ChevronsUpDown,
} from 'lucide-react';

import { useSession, signOut } from '@/lib/auth-client';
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
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';

/* ---------- Nav items ---------- */

const navItems = [
  { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { title: 'Resumes', href: '/resumes', icon: FileText },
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

/* ---------- Logo mark ---------- */

function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Resume/document shape */}
      <rect x="6" y="2" width="16" height="20" rx="2" className="fill-brand/15 stroke-brand" strokeWidth="1.5" />
      <path d="M17 2v4a1 1 0 001 1h4" className="stroke-brand" strokeWidth="1.5" strokeLinecap="round" />
      {/* Resume lines */}
      <line x1="10" y1="9" x2="18" y2="9" className="stroke-brand/60" strokeWidth="1" strokeLinecap="round" />
      <line x1="10" y1="12" x2="16" y2="12" className="stroke-brand/40" strokeWidth="1" strokeLinecap="round" />
      <line x1="10" y1="15" x2="17" y2="15" className="stroke-brand/40" strokeWidth="1" strokeLinecap="round" />
      {/* Anvil shape at bottom */}
      <path d="M4 24h20l-2-3H6l-2 3z" className="fill-brand" />
      <rect x="10" y="21" width="8" height="3" rx="0.5" className="fill-brand/80" />
    </svg>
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
                  onSelect={() => router.push('/settings')}
                >
                  <Settings />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={handleLogout}>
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

      <SidebarRail />
    </Sidebar>
  );
}
