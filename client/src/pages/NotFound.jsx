import MentoraLogo from '../components/MentoraLogo'
import { Button, Card } from '../components/ui'

const NotFound = () => {
  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Card className="text-center py-10 space-y-4">
          <div className="flex justify-center">
            <MentoraLogo className="h-8 w-8 text-accent" />
          </div>
          <p className="text-xs font-medium text-accent">Error 404</p>
          <h1 className="font-serif text-[28px] font-medium text-ink">Page not found</h1>
          <p className="text-sm text-muted leading-relaxed">
            The page you requested does not exist or has been moved.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
            <Button to="/dashboard">Go to dashboard</Button>
            <Button to="/" variant="secondary">Back home</Button>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default NotFound
