import { Kanban } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function ApplicationsPage() {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <Card className="max-w-md text-center">
        <CardContent className="pt-8 pb-8">
          <Kanban className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <h2 className="mt-4 text-xl font-semibold text-foreground">
            Application Tracker
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your application tracker is coming soon. Visualize your job search
            pipeline from saved to offer.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
