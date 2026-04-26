import { CreditCard, Shield, Building2 } from "lucide-react";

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

        {/* ── White-Label Configuration ── */}
        <div className="card-surface p-6 md:col-span-2 border-voltage/20 bg-voltage/5">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-voltage/20">
              <span className="font-bold text-voltage">W</span>
            </div>
            <div>
              <h3 className="text-base font-semibold">
                White-Label Configuration
              </h3>
              <p className="text-xs text-muted-text">
                Customize the client portal and reporting experience
              </p>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-text">
                  Custom Domain (CNAME)
                </label>
                <div className="mt-1 flex items-center">
                  <span className="inline-flex h-10 items-center rounded-l-lg border border-r-0 border-voltage/15 bg-ink-deep px-3 text-sm text-muted-text">
                    https://
                  </span>
                  <input
                    defaultValue="client.acmemarketing.app"
                    className="flex h-10 w-full rounded-r-lg border border-voltage/15 bg-ink-surface px-3 text-sm text-platinum focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-text">
                  Primary Accent Color
                </label>
                <div className="mt-1 flex items-center gap-3">
                  <input
                    type="color"
                    defaultValue="#6B4EFF"
                    className="h-10 w-10 cursor-pointer rounded border border-voltage/15 bg-transparent p-0.5"
                  />
                  <input
                    defaultValue="#6B4EFF"
                    className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-3 text-sm text-platinum uppercase focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-text">
                  Sender Name (Email Auth)
                </label>
                <input
                  defaultValue="Acme Marketing AI"
                  className="mt-1 flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-3 text-sm text-platinum focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-medium">Feature Flags</h4>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  defaultChecked
                  className="h-4 w-4 rounded border-voltage/15 bg-ink-surface text-voltage focus:ring-voltage focus:ring-offset-ink-base"
                />
                <span className="text-sm">
                  Client-facing reports use Agency logo
                </span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  defaultChecked
                  className="h-4 w-4 rounded border-voltage/15 bg-ink-surface text-voltage focus:ring-voltage focus:ring-offset-ink-base"
                />
                <span className="text-sm">Hide all CampaignOS branding</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  defaultChecked
                  className="h-4 w-4 rounded border-voltage/15 bg-ink-surface text-voltage focus:ring-voltage focus:ring-offset-ink-base"
                />
                <span className="text-sm">
                  Allow clients to approve Strategy
                </span>
              </label>
              <div className="pt-4 flex justify-end">
                <button className="rounded-lg bg-voltage px-5 py-2 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20">
                  Save Configurations
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
