import { FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function ResumesPage() {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <Card className="max-w-md text-center">
        <CardContent className="pt-8 pb-8">
          <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <h2 className="mt-4 text-xl font-semibold text-foreground">
            Resume Bank
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your resume collection is coming soon. Create, manage, and track all
            your resumes in one place.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
