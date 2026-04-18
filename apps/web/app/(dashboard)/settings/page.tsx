import {
  Settings as SettingsIcon,
  CreditCard,
  Shield,
  Building2,
} from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-text">
          Agency configuration and billing
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card-surface p-6">
          <div className="flex items-center gap-3 mb-4">
            <Building2 className="h-5 w-5 text-voltage" />
            <h3 className="text-base font-semibold">Agency Profile</h3>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-muted-text">
                Agency Name
              </label>
              <input
                defaultValue="Acme Marketing"
                className="mt-1 flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
              />
            </div>
          </div>
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center gap-3 mb-4">
            <CreditCard className="h-5 w-5 text-gold" />
            <h3 className="text-base font-semibold">Billing</h3>
          </div>
          <div className="rounded-lg bg-ink-deep p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Agency Pro</p>
                <p className="text-xs text-muted-text">$349/mo</p>
              </div>
              <span className="inline-flex items-center rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-medium text-gold">
                Active
              </span>
            </div>
          </div>
          <button className="mt-3 rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2 text-xs font-medium text-muted-text transition-colors hover:text-platinum w-full">
            Manage Subscription
          </button>
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="h-5 w-5 text-signal" />
            <h3 className="text-base font-semibold">Security</h3>
          </div>
          <div className="space-y-2">
            <button className="rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2 text-xs font-medium text-muted-text transition-colors hover:text-platinum w-full text-left">
              Change Password
            </button>
            <button className="rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2 text-xs font-medium text-muted-text transition-colors hover:text-platinum w-full text-left">
              Manage API Keys
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
