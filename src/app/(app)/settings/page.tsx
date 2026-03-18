import { Settings } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function SettingsPage() {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <Card className="max-w-md text-center">
        <CardContent className="pt-8 pb-8">
          <Settings className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <h2 className="mt-4 text-xl font-semibold text-foreground">
            Settings
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your settings panel is coming soon. Profile, API keys, theme
            preferences, and defaults.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
