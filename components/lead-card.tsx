import { draftMessageAction, updateLeadStatusAction } from "@/app/actions";
import type { Lead } from "@/types/leads";
import styles from "@/components/panel.module.css";

function statusLabel(status: Lead["status"]) {
  switch (status) {
    case "new":
      return "New";
    case "saved":
      return "Saved";
    case "drafted":
      return "Drafted";
    case "contacted":
      return "Contacted";
    default:
      return status;
  }
}

export function LeadCard({ lead }: { lead: Lead }) {
  return (
    <article className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <p className={styles.cardTitle}>{lead.fullName}</p>
          <p className={styles.cardSubtitle}>{lead.headline}</p>
        </div>
        <span className={styles.score}>{lead.fitScore}</span>
      </div>

      <div className={styles.metaList}>
        <span>{lead.company}</span>
        <span>{lead.location}</span>
        <a href={lead.linkedinUrl} rel="noreferrer" target="_blank">
          LinkedIn profile
        </a>
      </div>

      <p className={styles.notes}>{lead.notes}</p>

      <div className={styles.statusRow}>
        <span className={styles.statusChip}>{statusLabel(lead.status)}</span>
        {lead.website ? (
          <a href={lead.website} rel="noreferrer" target="_blank">
            Visit website
          </a>
        ) : null}
      </div>

      <form action={updateLeadStatusAction} className={styles.inlineForm}>
        <input name="leadId" type="hidden" value={lead.id} />
        <select defaultValue={lead.status} name="status">
          <option value="new">New</option>
          <option value="saved">Saved</option>
          <option value="drafted">Drafted</option>
          <option value="contacted">Contacted</option>
        </select>
        <button type="submit">Update status</button>
      </form>

      <form action={draftMessageAction} className={styles.form}>
        <input name="leadId" type="hidden" value={lead.id} />
        <label>
          <span>Offer for this lead</span>
          <input
            defaultValue="Done-for-you outbound lead generation"
            name="offer"
            required
          />
        </label>

        <div className={styles.row}>
          <label>
            <span>Tone</span>
            <input defaultValue="Warm, concise, credible" name="tone" />
          </label>

          <label>
            <span>CTA</span>
            <input
              defaultValue="Worth a short conversation next week?"
              name="callToAction"
            />
          </label>
        </div>

        <button type="submit">Draft outreach with Gemini</button>
      </form>

      {lead.lastContactDraft ? (
        <div className={styles.draftBox}>
          <p className={styles.draftLabel}>Latest draft</p>
          <pre>{lead.lastContactDraft}</pre>
        </div>
      ) : null}
    </article>
  );
}
