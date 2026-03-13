import { findLeadsAction } from "@/app/actions";
import styles from "@/components/panel.module.css";

export function FindLeadsForm() {
  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <span className={styles.eyebrow}>Lead Discovery</span>
        <h2>Describe your market and let Gemini suggest prospects</h2>
      </div>

      <form action={findLeadsAction} className={styles.form}>
        <label>
          <span>Market</span>
          <input name="market" placeholder="B2B SaaS" required />
        </label>

        <label>
          <span>Offer</span>
          <input
            name="offer"
            placeholder="Done-for-you outbound lead generation"
            required
          />
        </label>

        <label>
          <span>Ideal customer profile</span>
          <textarea
            name="idealCustomerProfile"
            placeholder="Founders and heads of growth at SaaS companies with 5-50 employees"
            rows={4}
            required
          />
        </label>

        <div className={styles.row}>
          <label>
            <span>Geography</span>
            <input name="geography" placeholder="US, UK, Canada" required />
          </label>

          <label>
            <span>Extra context</span>
            <input
              name="extraContext"
              placeholder="Prefer recently funded companies"
            />
          </label>
        </div>

        <button className={styles.primaryButton} type="submit">
          Generate and save leads
        </button>
      </form>
    </section>
  );
}
