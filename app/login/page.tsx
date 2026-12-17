import { signIn } from "../actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="login">
      <form action={signIn} className="card">
        <h1>Appels Ringover</h1>
        <p className="muted">Connectez-vous pour accéder aux transcriptions.</p>
        <label>
          E-mail
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Mot de passe
          <input name="password" type="password" required autoComplete="current-password" />
        </label>
        {error && <p className="error">E-mail ou mot de passe incorrect.</p>}
        <button type="submit">Se connecter</button>
      </form>
    </main>
  );
}
