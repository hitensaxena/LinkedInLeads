import { signInAction, signUpAction } from "@/app/auth-actions";
import styles from "@/components/panel.module.css";
import { getAuthState } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function LoginPage() {
  const auth = await getAuthState();

  if (!auth.configured) {
    return (
      <main className={styles.page}>
        <section className={styles.hero}>
          <span className={styles.eyebrow}>Auth Setup</span>
          <h1 className={styles.heroTitle}>Configure Supabase to sign in</h1>
          <p className={styles.heroCopy}>
            Add the Supabase URL, anon key, and service role key in your
            environment before using the operator login flow.
          </p>
        </section>
      </main>
    );
  }

  if (auth.user) {
    redirect("/");
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <span className={styles.eyebrow}>Operator Login</span>
        <h1 className={styles.heroTitle}>Sign in to your LeadPilot workspace</h1>
        <p className={styles.heroCopy}>
          This sprint uses single-operator auth. Sign in to access your
          workspace, or create the first operator account if you are setting up
          the app for the first time.
        </p>
      </section>

      <section className={styles.layout}>
        <article className={styles.panel}>
          <div className={styles.panelHeader}>
            <span className={styles.eyebrow}>Sign In</span>
            <h2>Use your existing operator account</h2>
          </div>
          <form action={signInAction} className={styles.form}>
            <label>
              <span>Email</span>
              <input name="email" required type="email" />
            </label>
            <label>
              <span>Password</span>
              <input name="password" required type="password" />
            </label>
            <button className={styles.primaryButton} type="submit">
              Sign in
            </button>
          </form>
        </article>

        <article className={styles.panel}>
          <div className={styles.panelHeader}>
            <span className={styles.eyebrow}>Create Account</span>
            <h2>Create the first operator login</h2>
          </div>
          <form action={signUpAction} className={styles.form}>
            <label>
              <span>Full name</span>
              <input name="fullName" required />
            </label>
            <label>
              <span>Email</span>
              <input name="email" required type="email" />
            </label>
            <label>
              <span>Password</span>
              <input minLength={8} name="password" required type="password" />
            </label>
            <button className={styles.primaryButton} type="submit">
              Create account
            </button>
          </form>
        </article>
      </section>
    </main>
  );
}
