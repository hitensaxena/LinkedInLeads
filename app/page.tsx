import { bootstrapWorkspaceAction, signOutAction } from "@/app/auth-actions";
import { CampaignBuilder } from "@/components/campaign-builder";
import {
  CampaignSection,
  DiscoveryQueueSection,
  LeadBoardSection,
  OutreachOpsSection
} from "@/components/dashboard-sections";
import styles from "@/components/panel.module.css";
import { getActorContext, getAuthState } from "@/lib/auth";
import { getAppDataSource, getWorkspaceState } from "@/lib/repository";
import { redirect } from "next/navigation";

function SetupPanel({
  title,
  body,
  action
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <span className={styles.eyebrow}>LeadPilot Setup</span>
        <h1 className={styles.heroTitle}>{title}</h1>
        <p className={styles.heroCopy}>{body}</p>
        {action ? <div className={styles.buttonRow}>{action}</div> : null}
      </section>
    </main>
  );
}

export default async function HomePage({
  searchParams
}: {
  searchParams?: Promise<{ gmail?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const auth = await getAuthState();

  if (!auth.configured) {
    return (
      <SetupPanel
        title="Supabase auth and database are not configured yet"
        body="Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in .env.local, then run the SQL schema before using the authenticated dashboard."
      />
    );
  }

  if (!auth.user) {
    redirect("/login");
  }

  const actor = await getActorContext();

  if (!actor) {
    return (
      <SetupPanel
        title="Bootstrap your operator workspace"
        body="You are signed in, but no LeadPilot workspace is attached to this account yet. Create the initial workspace, starter campaign, and Gmail placeholder to begin."
        action={
          <>
            <form action={bootstrapWorkspaceAction}>
              <button className={styles.primaryButton} type="submit">
                Bootstrap workspace
              </button>
            </form>
            <form action={signOutAction}>
              <button className={styles.ghostButton} type="submit">
                Sign out
              </button>
            </form>
          </>
        }
      />
    );
  }

  const state = await getWorkspaceState(actor);
  const pendingReview = state.discoveryCandidates.filter((item) => item.status === "pending").length;
  const draftCount = state.messageDrafts.length;
  const sentCount = state.sendAttempts.filter((item) => item.status === "success").length;
  const replyCount = state.replyEvents.length;
  const dataSource = getAppDataSource();
  const gmailStatus = resolvedSearchParams?.gmail;

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.buttonRow}>
          <span className={styles.eyebrow}>LeadPilot V1</span>
          <span className={styles.eyebrow}>Source: {dataSource}</span>
        </div>
        <h1 className={styles.heroTitle}>
          AI-led lead discovery, evidence-based drafting, and controlled outreach
        </h1>
        <p className={styles.heroCopy}>
          Logged in as {auth.user.email}. This workspace is now backed by
          Supabase and scoped to a single authenticated operator. Discovery,
          drafting, and outreach continue to use the same product flow on top of
          durable storage.
        </p>
        {gmailStatus ? (
          <div className={styles.errorBanner}>
            Gmail status: {gmailStatus === "connected" ? "connected successfully" : gmailStatus}
          </div>
        ) : null}

        <div className={styles.heroGrid}>
          <div className={styles.heroStat}>
            <strong>{state.campaigns.length}</strong>
            <span>Campaigns</span>
          </div>
          <div className={styles.heroStat}>
            <strong>{pendingReview}</strong>
            <span>Pending review</span>
          </div>
          <div className={styles.heroStat}>
            <strong>{draftCount}</strong>
            <span>Generated drafts</span>
          </div>
          <div className={styles.heroStat}>
            <strong>{sentCount + replyCount}</strong>
            <span>Send and reply events</span>
          </div>
        </div>

        <div className={styles.buttonRow}>
          <form action={signOutAction}>
            <button className={styles.ghostButton} type="submit">
              Sign out
            </button>
          </form>
        </div>
      </section>

      <section className={styles.layout}>
        <CampaignBuilder />

        <div className={styles.stack}>
          <CampaignSection state={state} />
          <DiscoveryQueueSection state={state} />
          <LeadBoardSection state={state} />
          <OutreachOpsSection state={state} />
        </div>
      </section>
    </main>
  );
}
