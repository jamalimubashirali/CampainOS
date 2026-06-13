import { AlertCircle } from "lucide-react";
import { clientsApi } from "@/lib/api";
import ClientPortalInteractive from "./ClientPortalInteractive";

export default async function ReportingPortalPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;

  let portalData = null;
  let fetchError = null;

  try {
    portalData = await clientsApi.getByDomain(domain);
  } catch (err: any) {
    console.error("Failed to load portal data", err);
    fetchError = err.message || "Portal not found";
  }

  if (fetchError || !portalData) {
    return (
      <div className="min-h-screen bg-ink-base text-platinum flex flex-col items-center justify-center p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-alert/10 mb-4 text-alert">
          <AlertCircle className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Portal Not Configured</h1>
        <p className="mt-2 text-sm text-muted-text max-w-md">
          The reporting portal for domain <span className="text-platinum font-semibold">{domain}</span> has not been configured or is temporarily unavailable.
        </p>
        <a href="/" className="mt-6 rounded-lg bg-voltage px-5 py-2.5 text-xs font-semibold text-white transition-all hover:bg-voltage-hover">
          Back to Home
        </a>
      </div>
    );
  }

  const { client, agency, campaigns, assets } = portalData;

  return (
    <ClientPortalInteractive
      client={client}
      agency={agency}
      initialCampaigns={campaigns}
      initialAssets={assets || []}
      domain={domain}
    />
  );
}
