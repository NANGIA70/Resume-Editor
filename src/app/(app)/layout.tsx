import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      {/* AppSidebar will be added in Plan 07-02 */}
      <SidebarInset>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
