import { LayoutDashboard } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function DashboardPage() {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <Card className="max-w-md text-center">
        <CardContent className="pt-8 pb-8">
          <LayoutDashboard className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <h2 className="mt-4 text-xl font-semibold text-foreground">
            Dashboard
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your command center is coming soon. Stats, quick actions, and
            application pipeline — all at a glance.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
