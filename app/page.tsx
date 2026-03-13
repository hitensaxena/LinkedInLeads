import { FindLeadsForm } from "@/components/find-leads-form";
import { LeadCard } from "@/components/lead-card";
import styles from "@/components/panel.module.css";
import { getLeads } from "@/lib/leads";

export default async function HomePage() {
  const leads = await getLeads();
  const draftedCount = leads.filter((lead) => lead.status === "drafted").length;
  const contactedCount = leads.filter((lead) => lead.status === "contacted").length;

  return (
    <main>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <span className={styles.eyebrow}>Next.js Starter</span>
          <h1 className={styles.heroTitle}>LeadPilot for research, saving, and drafting outreach</h1>
          <p className={styles.heroCopy}>
            This starter gives you a simple workspace to define your market,
            generate prospect ideas with Gemini, save them locally, and prepare
            outreach drafts for review before sending. It intentionally avoids
            direct LinkedIn scraping or account automation so the project stays
            adaptable and safer to extend.
          </p>
        </div>
      </section>

      <section className={styles.dashboard}>
        <FindLeadsForm />

        <div className={styles.column}>
          <header className={styles.columnHeader}>
            <span className={styles.eyebrow}>Lead Workspace</span>
            <h2>Saved leads</h2>
            <p>
              Review generated leads, adjust their status, and create
              personalized outreach drafts with Gemini.
            </p>

            <div className={styles.stats}>
              <div className={styles.stat}>
                <span className={styles.statValue}>{leads.length}</span>
                <span className={styles.statLabel}>Total leads</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statValue}>{draftedCount}</span>
                <span className={styles.statLabel}>Drafted</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statValue}>{contactedCount}</span>
                <span className={styles.statLabel}>Contacted</span>
              </div>
            </div>
          </header>

          {leads.length ? (
            leads.map((lead) => <LeadCard key={lead.id} lead={lead} />)
          ) : (
            <div className={styles.emptyState}>
              No leads yet. Fill out the brief on the left to generate your
              first batch.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
