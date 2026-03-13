import { createCampaignAction } from "@/app/actions";
import styles from "@/components/panel.module.css";

export function CampaignBuilder() {
  return (
    <section className={`${styles.panel} ${styles.sticky}`}>
      <div className={styles.panelHeader}>
        <span className={styles.eyebrow}>Campaign Builder</span>
        <h2>Create the next AI-led campaign</h2>
        <p>
          Define the ICP, post signals, exclusions, and sending guardrails. New
          campaigns start in draft and wait for your sample approval.
        </p>
      </div>

      <form action={createCampaignAction} className={styles.form}>
        <label>
          <span>Name</span>
          <input defaultValue="Growth leaders discussing pipeline friction" name="name" required />
        </label>

        <label>
          <span>Offer</span>
          <input
            defaultValue="Done-for-you outbound lead generation"
            name="offer"
            required
          />
        </label>

        <label>
          <span>Geography</span>
          <input defaultValue="US, UK, India" name="geography" required />
        </label>

        <label>
          <span>ICP summary</span>
          <textarea
            defaultValue="Founders, heads of growth, and revenue leaders at B2B SaaS companies actively discussing outbound, hiring, or pipeline problems."
            name="icpSummary"
            rows={4}
            required
          />
        </label>

        <label>
          <span>Keywords</span>
          <input
            defaultValue="outbound, pipeline, lead gen, SDR hiring"
            name="keywords"
          />
        </label>

        <label>
          <span>Negative keywords</span>
          <input defaultValue="student, internship, looking for job" name="negativeKeywords" />
        </label>

        <label>
          <span>Person signals</span>
          <input defaultValue="founder, head of growth, revenue leader" name="personSignals" />
        </label>

        <label>
          <span>Company signals</span>
          <input defaultValue="B2B SaaS, hiring, 5-100 employees" name="companySignals" />
        </label>

        <label>
          <span>Post signals</span>
          <input defaultValue="pain point mention, growth target, process friction" name="postSignals" />
        </label>

        <label>
          <span>Messaging strategy</span>
          <textarea
            defaultValue="Write short, evidence-led emails that reference the post and offer a practical next step."
            name="messagingStrategy"
            rows={3}
          />
        </label>

        <div className={styles.threeCol}>
          <label>
            <span>Daily cap</span>
            <input defaultValue="20" min="1" name="dailyCap" type="number" />
          </label>
          <label>
            <span>Hourly cap</span>
            <input defaultValue="5" min="1" name="hourlyCap" type="number" />
          </label>
          <label>
            <span>Delay (mins)</span>
            <input defaultValue="20" min="1" name="minDelayMinutes" type="number" />
          </label>
        </div>

        <div className={styles.row}>
          <label>
            <span>Window start</span>
            <input defaultValue="09:00" name="allowedWindowStart" type="time" />
          </label>
          <label>
            <span>Window end</span>
            <input defaultValue="17:30" name="allowedWindowEnd" type="time" />
          </label>
        </div>

        <div className={styles.row}>
          <label>
            <span>Bounce stop threshold %</span>
            <input defaultValue="5" min="1" name="bounceRateThreshold" type="number" />
          </label>
          <label>
            <span>Stop on reply</span>
            <select defaultValue="on" name="stopOnReply">
              <option value="on">Enabled</option>
              <option value="off">Disabled</option>
            </select>
          </label>
        </div>

        <button className={styles.primaryButton} type="submit">
          Save campaign
        </button>
      </form>
    </section>
  );
}
