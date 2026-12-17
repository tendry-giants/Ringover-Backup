# Appels Ringover → Supabase (hébergé sur Vercel)

Chaque nuit, l'app récupère les appels enregistrés de Lalaina via l'API Ringover. Elle anonymise les
transcriptions (téléphones, e-mails, IBAN, cartes, adresses, noms listés) et les stocke dans Supabase. L'audio
n'est pas conservé. Une interface protégée par mot de passe permet de consulter, rechercher et exporter les appels
au format JSONL pour entraîner une IA.

## 1. Supabase

1. Créez un projet sur supabase.com. Choisissez de préférence une région en Europe (Francfort, Paris…).
2. **SQL Editor > New query** : collez le contenu de `supabase/schema.sql`, puis cliquez sur **Run**.
3. **Authentication > Sign In / Providers** : désactivez **« Allow new users to sign up »**, pour que personne
   ne puisse créer de compte.
4. **Authentication > Users > Add user > Create new user** : créez votre compte (e-mail + mot de passe) et
   cochez « Auto Confirm User ».
5. **Project Settings > API** : notez la *Project URL*, la clé *anon public* et la clé *service_role*.
   La clé service_role donne tous les droits : ne la mettez que dans Vercel.

## 2. Clé API Ringover

Dashboard Ringover > **Développeur > API > Générer une clé API**, avec la permission de **lecture des appels**.

## 3. Mise en ligne sur Vercel

1. Mettez ce dossier sur GitHub (dépôt **privé**).
2. Sur vercel.com : **Add New > Project**, importez le dépôt. Next.js est détecté automatiquement.
3. Avant de cliquer sur Deploy, ajoutez les **Environment Variables** listées dans `.env.example` :

| Variable | Valeur |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | clé anon public |
| `SUPABASE_SERVICE_ROLE_KEY` | clé service_role |
| `RINGOVER_API_KEY` | clé API Ringover |
| `RINGOVER_TARGET_USER` | `Lalaina` |
| `CRON_SECRET` | longue chaîne aléatoire (ex. générée sur un générateur de mots de passe, 40 caractères) |
| `HASH_SECRET` | autre longue chaîne aléatoire, **à ne plus changer** ensuite |
| `ANON_NAMES` | noms à masquer, séparés par des virgules |

4. Cliquez sur **Deploy**.

La tâche planifiée (`vercel.json`) tourne chaque jour vers 4 h 17 (heure de Bruxelles) et récupère les 3 derniers
jours. Ce recouvrement permet de compléter les transcriptions arrivées en retard.

## 4. Premier lancement

1. Ouvrez l'URL Vercel et connectez-vous avec le compte créé à l'étape 1.4.
2. Choisissez **« 90 derniers jours »** puis cliquez sur **Synchroniser maintenant** pour récupérer l'historique.
3. Cliquez sur un appel pour lire sa transcription, puis sur **Exporter pour l'IA** pour télécharger le fichier JSONL.

## Tester en local (optionnel)

```bash
npm install
cp .env.example .env.local   # puis remplir les valeurs
npm run dev                  # http://localhost:3000
```

## Bon à savoir

- **Champs Ringover** : le code s'adapte aux variantes connues de l'API (`call_list`, `cdr_id`, `transcription.speeches`…).
  Si une synchro renvoie « 0 appel » alors que Lalaina a des appels enregistrés, vérifiez dans le journal Vercel
  (Logs) la réponse de l'API, puis ajustez `lib/ringover.ts`.
- **Anonymisation** : elle est automatique mais pas parfaite. Les noms de clients qui ne sont pas listés dans
  `ANON_NAMES` restent visibles. Relisez un échantillon avant l'entraînement.
- **RGPD** : les données restent dans votre projet Supabase. Prévoyez une durée de conservation et informez
  les personnes concernées.
