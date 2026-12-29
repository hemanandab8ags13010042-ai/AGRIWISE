import { AlertCircle, RefreshCw } from 'lucide-react';
import { Card } from './Card';
import { Button } from './Button';

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <Card className="p-8 text-center space-y-3 border-rose-200 bg-rose-50/40">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-rose-950">{title}</h3>
      {message && <p className="mx-auto max-w-md text-xs sm:text-sm text-rose-800/85">{message}</p>}
      {onRetry && (
        <div className="pt-1">
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </Button>
        </div>
      )}
    </Card>
  );
}
