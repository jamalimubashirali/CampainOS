"use client";

import { useState } from "react";
import { 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Calendar, 
  DollarSign, 
  Briefcase, 
  MessageSquare, 
  Sparkles, 
  FileText, 
  Mail, 
  Megaphone, 
  Image as ImageIcon,
  Loader2
} from "lucide-react";
import { clientsApi, type Campaign, type Asset } from "@/lib/api";

interface ClientPortalInteractiveProps {
  client: any;
  agency: any;
  initialCampaigns: Campaign[];
  initialAssets: Asset[];
  domain: string;
}

export default function ClientPortalInteractive({
  client,
  agency,
  initialCampaigns,
  initialAssets,
  domain,
}: ClientPortalInteractiveProps) {
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns);
  const [assets] = useState<Asset[]>(initialAssets);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(
    initialCampaigns.length > 0 ? initialCampaigns[0].id : null
  );
  
  const [feedback, setFeedback] = useState("");
  const [actionLoading, setActionLoading] = useState<"approve" | "reject" | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const selectedCampaign = campaigns.find((c) => c.id === selectedCampaignId);
  const selectedAssets = assets.filter((a) => a.campaignId === selectedCampaignId);

  const totalBudget = campaigns.reduce((sum, c) => sum + (Number(c.brief.budget) || 0), 0);
  const completedCampaigns = campaigns.filter(c => c.status === "completed" || c.status === "live").length;
  const reviewCampaigns = campaigns.filter(c => c.status === "review").length;

  const handleApproveReject = async (action: "approve" | "reject") => {
    if (!selectedCampaignId) return;
    setActionLoading(action);
    setMessage(null);

    try {
      await clientsApi.publicApprove(selectedCampaignId, action, feedback);
      
      // Update local campaigns list status
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === selectedCampaignId
            ? { ...c, status: action === "approve" ? "publishing" : "failed" }
            : c
        )
      );

      setMessage({
        type: "success",
        text: action === "approve" 
          ? "Campaign approved! Assets are now queueing for publishing." 
          : "Revision feedback submitted to the agency."
      });
      setFeedback("");
    } catch (err: any) {
      console.error(err);
      setMessage({
        type: "error",
        text: err.message || "Failed to update campaign approval state."
      });
    } finally {
      setActionLoading(null);
    }
  };

  const accentColor = (agency.whiteLabelConfig?.accentColor as string) || "#6B4EFF";

  return (
    <div 
      className="min-h-screen bg-ink-base text-platinum" 
      style={{ "--accent-color": accentColor } as React.CSSProperties}
    >
      {/* Header */}
      <header className="border-b border-voltage/10 bg-ink-surface/50 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto max-w-5xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div 
              className="h-9 w-9 rounded flex items-center justify-center font-bold text-white shadow-md text-sm"
              style={{ backgroundColor: accentColor }}
            >
              {client.name.charAt(0)}
            </div>
            <div>
              <span className="font-semibold tracking-tight text-lg block leading-none">
                {client.name}
              </span>
              <span className="text-[10px] text-muted-text">
                Powered by {agency.name}
              </span>
            </div>
          </div>
          <div className="text-xs text-muted-text">
            Portal: <span className="text-platinum font-medium">{domain}</span>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="mx-auto max-w-5xl px-6 py-12 space-y-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-gold" />
              Campaign Review Center
            </h1>
            <p className="mt-2 text-sm text-muted-text">
              Review and approve copy, email flows, ads, and visuals generated for your brand.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-text border border-voltage/10 bg-ink-surface/40 px-3 py-2 rounded-lg">
            <Calendar className="h-4 w-4 text-voltage" />
            <span>Onboarded: {new Date(client.createdAt).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-voltage/10 bg-ink-surface p-6 shadow-xl">
            <div className="flex items-center gap-3 text-muted-text mb-4">
              <Briefcase className="h-5 w-5 text-voltage" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Active Campaigns
              </span>
            </div>
            <p className="text-4xl font-bold tracking-tight">{campaigns.length}</p>
            <p className="text-xs text-muted-text mt-2">
              Total brand pushes initiated
            </p>
          </div>
          <div className="rounded-xl border border-voltage/10 bg-ink-surface p-6 shadow-xl">
            <div className="flex items-center gap-3 text-muted-text mb-4">
              <DollarSign className="h-5 w-5 text-signal" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Total Budget
              </span>
            </div>
            <p className="text-4xl font-bold tracking-tight">
              ${totalBudget.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </p>
            <p className="text-xs text-signal mt-2 font-medium">
              Allocated across marketing channels
            </p>
          </div>
          <div className="rounded-xl border border-voltage/10 bg-ink-surface p-6 shadow-xl">
            <div className="flex items-center gap-3 text-muted-text mb-4">
              <CheckCircle className="h-5 w-5 text-gold" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Completed & Live
              </span>
            </div>
            <p className="text-4xl font-bold tracking-tight">{completedCampaigns}</p>
            <p className="text-xs text-muted-text mt-2">
              {reviewCampaigns} campaign(s) awaiting your review
            </p>
          </div>
        </div>

        {/* Action Message Banner */}
        {message && (
          <div 
            className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm ${
              message.type === "success" 
                ? "border-signal/30 bg-signal/10 text-signal" 
                : "border-alert/30 bg-alert/10 text-alert"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle className="h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0" />
            )}
            <span>{message.text}</span>
            <button 
              onClick={() => setMessage(null)}
              className="ml-auto text-xs hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Left: Campaigns Menu */}
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-text px-1">
              Select Campaign
            </h2>
            <div className="space-y-2">
              {campaigns.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedCampaignId(c.id);
                    setMessage(null);
                    setFeedback("");
                  }}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex flex-col gap-2 ${
                    selectedCampaignId === c.id
                      ? "border-voltage bg-ink-surface shadow-md"
                      : "border-voltage/5 bg-ink-surface/40 hover:border-voltage/20"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-semibold text-sm line-clamp-1">
                      {c.brief.goal || "Brand Expansion"}
                    </span>
                    <span 
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider shrink-0 ${
                        c.status === "completed" || c.status === "live"
                          ? "bg-signal/15 text-signal"
                          : c.status === "review"
                          ? "bg-gold/15 text-gold border border-gold/20"
                          : c.status === "failed"
                          ? "bg-alert/15 text-alert"
                          : "bg-voltage/15 text-voltage"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-muted-text mt-1">
                    <span>Budget: ${c.brief.budget?.toLocaleString()}</span>
                    <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Selected Campaign Details & Assets */}
          <div className="lg:col-span-2 space-y-6">
            {selectedCampaign ? (
              <>
                {/* Brief Header */}
                <div className="card-surface p-6 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-xl font-semibold">{selectedCampaign.brief.goal}</h2>
                      <p className="text-xs text-muted-text mt-1">
                        Timeline: {selectedCampaign.brief.timeline || "TBD"} | Target: {selectedCampaign.brief.audience}
                      </p>
                    </div>
                  </div>

                  {selectedCampaign.brief.channels && (
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {selectedCampaign.brief.channels.map((chan) => (
                        <span key={chan} className="bg-ink-deep text-muted-text text-[10px] px-2.5 py-1 rounded-md uppercase font-semibold">
                          {chan}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Assets Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-voltage" />
                    Generated Assets
                  </h3>

                  {selectedAssets.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-voltage/10 p-12 text-center text-muted-text">
                      <Briefcase className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No assets have been generated for this campaign yet.</p>
                      <p className="text-xs mt-1 text-muted-text/75">
                        {selectedCampaign.status === "running" 
                          ? "AI Agents are currently working on copy and creatives."
                          : "Run campaign from the dashboard to start generation."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {selectedAssets.map((asset) => (
                        <div 
                          key={asset.id}
                          className="rounded-xl border border-voltage/10 bg-ink-surface overflow-hidden shadow-lg"
                        >
                          {/* Asset Header */}
                          <div className="px-5 py-3.5 bg-ink-deep/40 border-b border-voltage/5 flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-muted-text flex items-center gap-2">
                              {asset.type === "copy" && <FileText className="h-4 w-4 text-gold" />}
                              {asset.type === "image" && <ImageIcon className="h-4 w-4 text-signal" />}
                              {asset.type === "email" && <Mail className="h-4 w-4 text-voltage" />}
                              {asset.type === "ad_creative" && <Megaphone className="h-4 w-4 text-gold" />}
                              {asset.type === "report" && <FileText className="h-4 w-4 text-muted-text" />}
                              {asset.type} asset
                            </span>
                            <span className="text-[10px] text-muted-text">
                              {new Date(asset.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          {/* Asset Body */}
                          <div className="p-6 space-y-4">
                            {asset.type === "copy" && (
                              <div className="space-y-4">
                                {asset.metadata?.category === "headlines" ? (
                                  <div className="space-y-2">
                                    <p className="text-xs font-semibold text-muted-text">Generated Headlines</p>
                                    <ul className="list-disc pl-5 space-y-1 text-sm text-platinum/90 leading-relaxed">
                                      {asset.contentText?.split("\n").map((headline, i) => (
                                        <li key={i}>{headline}</li>
                                      ))}
                                    </ul>
                                  </div>
                                ) : (
                                  <div className="space-y-1">
                                    {asset.metadata?.channel && (
                                      <span className="bg-voltage/10 text-voltage text-[10px] px-2 py-0.5 rounded uppercase font-semibold">
                                        {asset.metadata.channel}
                                      </span>
                                    )}
                                    <p className="text-sm leading-relaxed whitespace-pre-line text-platinum/95 mt-2">
                                      {asset.contentText}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}

                            {asset.type === "image" && (
                              <div className="space-y-3">
                                <p className="text-xs font-semibold text-muted-text">AI Image Prompt ({asset.metadata?.channel})</p>
                                <div className="p-4 rounded-lg bg-ink-deep text-sm text-platinum/90 italic leading-relaxed">
                                  "{asset.contentText}"
                                </div>
                                <div className="h-44 w-full bg-ink-deep/50 rounded-lg flex items-center justify-center border border-dashed border-voltage/10 text-xs text-muted-text flex-col gap-1">
                                  <ImageIcon className="h-8 w-8 opacity-40 mb-1" />
                                  <span>Visual preview will render on approval</span>
                                </div>
                              </div>
                            )}

                            {asset.type === "email" && (
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="text-xs font-semibold text-muted-text">
                                    Subject: {asset.metadata?.subject}
                                  </span>
                                  <span className="bg-gold/10 text-gold text-[9px] px-1.5 py-0.5 rounded uppercase font-semibold">
                                    Day {asset.metadata?.day}
                                  </span>
                                </div>
                                <p className="text-sm text-platinum/90 mt-1">{asset.metadata?.purpose}</p>
                              </div>
                            )}

                            {asset.type === "ad_creative" && (
                              <div className="space-y-2">
                                <span className="text-xs font-semibold text-muted-text block">
                                  Ad Group: {asset.metadata?.groupName}
                                </span>
                                <p className="text-sm text-platinum/90 leading-relaxed whitespace-pre-line mt-2">
                                  {asset.contentText}
                                </p>
                              </div>
                            )}

                            {asset.type === "report" && (
                              <div className="space-y-2">
                                <p className="text-sm leading-relaxed whitespace-pre-line text-platinum/90">
                                  {asset.contentText}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* HITL Action Area */}
                {selectedCampaign.status === "review" && (
                  <div className="card-surface p-6 border-t-2 border-voltage space-y-4 shadow-xl">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-text flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-voltage" />
                      Approve or Request Revisions
                    </h3>
                    
                    <textarea
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Add feedback or review changes here (optional if approving, required if requesting changes)..."
                      className="w-full h-24 rounded-lg bg-ink-deep border border-voltage/10 p-3 text-sm text-platinum placeholder:text-muted-text/50 focus:outline-none focus:border-voltage/40 transition-colors resize-none"
                    />

                    <div className="flex gap-4">
                      <button
                        onClick={() => handleApproveReject("approve")}
                        disabled={!!actionLoading}
                        className="flex-1 rounded-lg bg-voltage py-3 text-xs font-semibold text-white transition-all hover:bg-voltage-hover disabled:opacity-50 flex items-center justify-center gap-2 shadow-md shadow-voltage/10"
                      >
                        {actionLoading === "approve" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle className="h-4 w-4" />
                        )}
                        Approve & Launch Campaign
                      </button>
                      <button
                        onClick={() => handleApproveReject("reject")}
                        disabled={!!actionLoading || !feedback.trim()}
                        className="flex-1 rounded-lg border border-alert/20 bg-alert/5 py-3 text-xs font-semibold text-alert transition-all hover:bg-alert/15 disabled:opacity-30 flex items-center justify-center gap-2"
                      >
                        {actionLoading === "reject" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        Request Revisions
                      </button>
                    </div>
                    {!feedback.trim() && (
                      <p className="text-[10px] text-muted-text text-center italic">
                        Revision requests require feedback message.
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-20 text-muted-text card-surface">
                <Briefcase className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Select a campaign from the menu to inspect assets.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
