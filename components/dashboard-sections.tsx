import {
  approveCampaignSampleAction,
  connectGmailAction,
  emergencyStopCampaignAction,
  generateDraftAction,
  launchCampaignAction,
  pauseCampaignAction,
  reviewCandidateAction,
  runSchedulerAction,
  startDiscoveryRunAction,
  syncRepliesAction
} from "@/app/actions";
import styles from "@/components/panel.module.css";
import { getCampaignPerformance } from "@/lib/outreach";
import type { WorkspaceState } from "@/types/domain";

function countForCampaign<T extends { campaignId: string }>(items: T[], campaignId: string) {
  return items.filter((item) => item.campaignId === campaignId).length;
}

export function CampaignSection({ state }: { state: WorkspaceState }) {
  return (
    <section className={styles.section}>
      <header className={styles.sectionHeader}>
        <span className={styles.eyebrow}>Campaigns</span>
        <h2>Discovery, approval, and send orchestration</h2>
        <p>
          Each campaign controls the ICP, operator-reviewed discovery flow, and
          the send policy used once the first sample is approved.
        </p>
      </header>

      {state.campaigns.map((campaign) => {
        const drafts = state.messageDrafts.filter((item) => item.campaignId === campaign.id);
        const performance = getCampaignPerformance(campaign, drafts);

        return (
          <article className={styles.card} key={campaign.id}>
            <div className={styles.campaignHeader}>
              <div>
                <p className={styles.title}>{campaign.name}</p>
                <p className={styles.subtitle}>{campaign.icpSummary}</p>
              </div>
              <span className={styles.statusBadge}>{campaign.approvalState}</span>
            </div>

            <div className={styles.chipRow}>
              {campaign.keywords.map((keyword) => (
                <span className={styles.chip} key={keyword}>
                  {keyword}
                </span>
              ))}
            </div>

            <div className={styles.metrics}>
              <div className={styles.metric}>
                <strong>{countForCampaign(state.discoveryCandidates, campaign.id)}</strong>
                <span>Review items</span>
              </div>
              <div className={styles.metric}>
                <strong>{countForCampaign(state.leads, campaign.id)}</strong>
                <span>Approved leads</span>
              </div>
              <div className={styles.metric}>
                <strong>{performance.approvedDrafts}</strong>
                <span>Sample-approved drafts</span>
              </div>
            </div>

            <div className={styles.smallNote}>
              Send window {campaign.sendPolicy.allowedWindowStart}-
              {campaign.sendPolicy.allowedWindowEnd} with a {performance.dailyCap}
              /day cap and {performance.hourlyCap}/hour cap.
            </div>

            <div className={styles.buttonRow}>
              <form action={startDiscoveryRunAction}>
                <input name="campaignId" type="hidden" value={campaign.id} />
                <button className={styles.button} type="submit">
                  Run discovery
                </button>
              </form>
              <form action={approveCampaignSampleAction}>
                <input name="campaignId" type="hidden" value={campaign.id} />
                <button className={styles.ghostButton} type="submit">
                  Approve sample
                </button>
              </form>
              <form action={launchCampaignAction}>
                <input name="campaignId" type="hidden" value={campaign.id} />
                <button className={styles.button} type="submit">
                  Launch auto-send
                </button>
              </form>
              <form action={pauseCampaignAction}>
                <input name="campaignId" type="hidden" value={campaign.id} />
                <button className={styles.ghostButton} type="submit">
                  Pause
                </button>
              </form>
              <form action={emergencyStopCampaignAction}>
                <input name="campaignId" type="hidden" value={campaign.id} />
                <button className={styles.dangerButton} type="submit">
                  Emergency stop
                </button>
              </form>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export function DiscoveryQueueSection({ state }: { state: WorkspaceState }) {
  const pending = state.discoveryCandidates.filter((item) => item.status === "pending");

  return (
    <section className={styles.section}>
      <header className={styles.sectionHeader}>
        <span className={styles.eyebrow}>Review Queue</span>
        <h2>Operator checkpoints before saving leads</h2>
        <p>
          Discovery batches land here first. Approving a candidate creates the
          lead, public contact candidates, and evidence records.
        </p>
      </header>

      {pending.length ? (
        <div className={styles.candidateGrid}>
          {pending.map((candidate) => (
            <article className={styles.card} key={candidate.id}>
              <div className={styles.leadHeader}>
                <div>
                  <p className={styles.title}>{candidate.fullName}</p>
                  <p className={styles.subtitle}>
                    {candidate.title} at {candidate.company}
                  </p>
                </div>
                <span className={styles.scoreBadge}>{candidate.confidence}</span>
              </div>

              <div className={styles.meta}>
                <span>{candidate.location}</span>
                <a href={candidate.linkedinProfileUrl} rel="noreferrer" target="_blank">
                  LinkedIn profile
                </a>
                <a href={candidate.sourcePostUrl} rel="noreferrer" target="_blank">
                  Source post
                </a>
              </div>

              <div className={styles.evidenceBox}>
                <h3>Review summary</h3>
                <div className={styles.signalList}>
                  <div className={styles.signalItem}>
                    <strong>AI summary</strong>
                    <span>{candidate.summary}</span>
                  </div>
                  <div className={styles.signalItem}>
                    <strong>Post snippet</strong>
                    <span>{candidate.postSnippet}</span>
                  </div>
                </div>
              </div>

              <div className={styles.chipRow}>
                {candidate.personSignals.map((signal) => (
                  <span className={styles.chip} key={signal}>
                    person: {signal}
                  </span>
                ))}
                {candidate.companySignals.map((signal) => (
                  <span className={styles.chip} key={signal}>
                    company: {signal}
                  </span>
                ))}
                {candidate.postSignals.map((signal) => (
                  <span className={styles.chip} key={signal}>
                    post: {signal}
                  </span>
                ))}
              </div>

              <div className={styles.smallNote}>
                Public contact hints: {candidate.publicContactHints.join(", ")}
              </div>

              <div className={styles.buttonRow}>
                <form action={reviewCandidateAction}>
                  <input name="candidateId" type="hidden" value={candidate.id} />
                  <input name="decision" type="hidden" value="approve" />
                  <button className={styles.button} type="submit">
                    Approve as lead
                  </button>
                </form>
                <form action={reviewCandidateAction}>
                  <input name="candidateId" type="hidden" value={candidate.id} />
                  <input name="decision" type="hidden" value="reject" />
                  <button className={styles.ghostButton} type="submit">
                    Reject
                  </button>
                </form>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className={styles.emptyState}>No pending review items. Run discovery to add a new batch.</div>
      )}
    </section>
  );
}

export function LeadBoardSection({ state }: { state: WorkspaceState }) {
  return (
    <section className={styles.section}>
      <header className={styles.sectionHeader}>
        <span className={styles.eyebrow}>Lead Board</span>
        <h2>Evidence-backed leads, contacts, and drafts</h2>
        <p>
          Every generated claim is tied to a stored post or company signal. Drafts
          use only the saved evidence shown here.
        </p>
      </header>

      {state.leads.length ? (
        <div className={styles.leadGrid}>
          {state.leads.map((lead) => {
            const signals = state.leadSignals.filter((item) => item.leadId === lead.id);
            const contacts = state.contactCandidates.filter((item) => item.leadId === lead.id);
            const draft = state.messageDrafts.find((item) => item.leadId === lead.id);

            return (
              <article className={styles.card} key={lead.id}>
                <div className={styles.leadHeader}>
                  <div>
                    <p className={styles.title}>{lead.fullName}</p>
                    <p className={styles.subtitle}>
                      {lead.title} at {lead.company}
                    </p>
                  </div>
                  <span className={styles.statusBadge}>{lead.status}</span>
                </div>

                <div className={styles.meta}>
                  <span>{lead.location}</span>
                  <span>Fit score {lead.fitScore}</span>
                  <span>Contact: {lead.chosenContactMethod}</span>
                </div>

                <div className={styles.evidenceBox}>
                  <h3>Evidence trail</h3>
                  <div className={styles.signalList}>
                    {signals.map((signal) => (
                      <div className={styles.signalItem} key={signal.id}>
                        <strong>
                          {signal.type}: {signal.label}
                        </strong>
                        <span>{signal.evidence}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={styles.evidenceBox}>
                  <h3>Contact candidates</h3>
                  <div className={styles.signalList}>
                    {contacts.map((contact) => (
                      <div className={styles.signalItem} key={contact.id}>
                        <strong>
                          {contact.method}: {contact.value}
                        </strong>
                        <span>
                          {contact.source} | confidence {contact.confidence} | {contact.verificationStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {!draft ? (
                  <form action={generateDraftAction}>
                    <input name="leadId" type="hidden" value={lead.id} />
                    <button className={styles.button} type="submit">
                      Generate personalized draft
                    </button>
                  </form>
                ) : (
                  <div className={styles.draftBox}>
                    <h3>Draft v{draft.version}</h3>
                    <p className={styles.smallNote}>{draft.personalizationBrief}</p>
                    <pre className={styles.draftText}>
                      Subject: {draft.subjectLine}
                      {"\n\n"}
                      {draft.emailBody}
                      {"\n\n"}Follow-up 1: {draft.followUp1}
                      {"\n\n"}Follow-up 2: {draft.followUp2}
                    </pre>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className={styles.emptyState}>
          Approved discovery candidates will appear here with public contact hints and evidence.
        </div>
      )}
    </section>
  );
}

export function OutreachOpsSection({ state }: { state: WorkspaceState }) {
  const connection = state.gmailConnections[0];
  const latestAudit = state.auditEvents.slice(0, 6);

  return (
    <section className={styles.section}>
      <header className={styles.sectionHeader}>
        <span className={styles.eyebrow}>Outreach Ops</span>
        <h2>Gmail connection, send engine, and inbox sync</h2>
        <p>
          This console lets you connect Gmail, run the scheduler, sync replies,
          and inspect the last orchestration events without leaving the app.
        </p>
      </header>

      <div className={styles.topRow}>
        <article className={styles.card}>
          <div className={styles.leadHeader}>
            <div>
              <p className={styles.title}>Gmail transport</p>
              <p className={styles.subtitle}>{connection.email}</p>
            </div>
            <span className={styles.statusBadge}>{connection.status}</span>
          </div>

          <div className={styles.smallNote}>
            Scopes: {connection.scopes.join(", ")}. In this dev build the Gmail
            connection powers real OAuth/send behavior when configured. If no
            refresh token is present, the workflow falls back to the mocked send
            engine.
          </div>

          <div className={styles.smallNote}>
            Refresh token: {connection.hasRefreshToken ? "available" : "missing"}
            {" | "}Last sync: {connection.lastSyncedAt ?? "not synced yet"}
          </div>

          <div className={styles.buttonRow}>
            <form action={connectGmailAction}>
              <button className={styles.button} type="submit">
                {connection.hasRefreshToken ? "Reconnect Gmail" : "Connect Gmail"}
              </button>
            </form>
            {state.campaigns.map((campaign) => (
              <form action={runSchedulerAction} key={`${campaign.id}-run`}>
                <input name="campaignId" type="hidden" value={campaign.id} />
                <button className={styles.ghostButton} type="submit">
                  Run scheduler for {campaign.name}
                </button>
              </form>
            ))}
            {state.campaigns.map((campaign) => (
              <form action={syncRepliesAction} key={`${campaign.id}-sync`}>
                <input name="campaignId" type="hidden" value={campaign.id} />
                <button className={styles.ghostButton} type="submit">
                  Sync replies for {campaign.name}
                </button>
              </form>
            ))}
          </div>
        </article>

        <article className={styles.card}>
          <div className={styles.leadHeader}>
            <div>
              <p className={styles.title}>Delivery snapshot</p>
              <p className={styles.subtitle}>Current queue and response health</p>
            </div>
          </div>

          <div className={styles.metrics}>
            <div className={styles.metric}>
              <strong>{state.scheduledSends.length}</strong>
              <span>Scheduled sends</span>
            </div>
            <div className={styles.metric}>
              <strong>{state.sendAttempts.filter((item) => item.status === "success").length}</strong>
              <span>Successful sends</span>
            </div>
            <div className={styles.metric}>
              <strong>{state.replyEvents.length}</strong>
              <span>Reply events</span>
            </div>
          </div>
        </article>
      </div>

      <article className={styles.card}>
        <div className={styles.timeline}>
          <h3>Latest audit events</h3>
          <div className={styles.auditList}>
            {latestAudit.map((event) => (
              <div className={styles.auditItem} key={event.id}>
                <strong>{event.eventType}</strong>
                <span>{event.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </article>
    </section>
  );
}
