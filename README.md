# IRON – Premium gymlogg (PWA)

**Live:** https://ffh4nrv2kv-ops.github.io/iron-app/

IRON är en svensk gymtracker i App Store-klass: logga set på sekunder, följ smarta program, se dina framsteg och håll streaken vid liv. Installera den på iPhone via **Dela → Lägg till på hemskärmen**.

## Funktioner
- **Livepass**: set på 1–2 tryck, settyper (uppvärmning/arbetsset/dropset/failure), RPE, "Förra gången", förslag på progression, automatisk vilotimer (ljud + vibration, −15/+15/hoppa över), supersets, anteckningar, svep för att klarmarkera/ta bort, plattkalkylator och 1RM-kalkylator, avslutningsskärm med konfetti och delbart sammanfattningskort (PNG).
- **321 övningar** med svenska namn, muskelgrupper, utrustning, instruktioner, formtips och muskelkarta. Sök, filter, favoriter, egna övningar.
- **Rutiner & mappar**, färdiga program (PPL, Över/Under, Helkropp, 5/3/1, Starting Strength, Hemmaträning) och en **smart programgenerator**.
- **Framsteg**: grafer per övning (uppskattat 1RM, max vikt, volym), PR-tavla med historik, muskelkarta fram/bak, träningskalender, vecko- och månadsrapporter.
- **Kropp**: vikt, fettprocent, mått och privata progressbilder (Supabase Storage) med jämförelse sida vid sida.
- **Kost lite**: kalori- och proteinmål efter mål, snabbloggning, proteinring, kreatin och tillskott med påminnelser.
- **Gemenskap**: streaks, märken, veckoutmaningar, sök användare, ömsesidiga vänner (som TikTok/Instagram), privat/publikt konto, bildflöde med gilla & kommentarer, topplistor.
- **GDPR & Juridik**: svensk integritetspolicy, användarvillkor, samtycke vid registrering/onboarding, CSV-export och full kontoradering via Edge Function (`delete-account`).
- **IRON Pro**: Stripe Payment Links med `client_reference_id` + `stripe-webhook` Edge Function för automatisk Pro-synk.
- **Offline-först**: allt sparas lokalt och köas för tvåvägssynk mot Supabase.

## Teknik
React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion + Recharts + Lucide. Supabase (Auth, Postgres med RLS, Storage, Edge Functions, Realtime). Service worker för offline.

## Kom igång lokalt
```bash
npm install
npm run dev
```

## Driftsättning av Supabase-backend
1. Skapa ett Supabase-projekt (region `eu-north-1` rekommenderas för Sverige) och kör `supabase/schema.sql` i **SQL Editor**.
2. Lägg till Redirect URL i **Authentication → URL Configuration**:
   - `https://ffh4nrv2kv-ops.github.io/iron-app/`
3. Deploya Edge Functions med Supabase CLI:
   ```bash
   supabase functions deploy delete-account
   supabase functions deploy stripe-webhook --no-verify-jwt
   ```
4. Lägg in GitHub Actions-hemligheter (använd **endast** publishable/anon key i frontend – aldrig `service_role`):
   ```bash
   gh secret set VITE_SUPABASE_URL
   gh secret set VITE_SUPABASE_ANON_KEY
   ```

## Koppla livebetalningar (Stripe)
1. Skapa två Stripe Payment Links (månads- och årsplan) och sätt GitHub Actions-hemligheterna:
   ```bash
   gh secret set VITE_STRIPE_PAYMENT_LINK_MONTHLY
   gh secret set VITE_STRIPE_PAYMENT_LINK_YEARLY
   ```
2. Skapa en webhook i Stripe Dashboard riktad mot `https://<PROJECT_REF>.supabase.co/functions/v1/stripe-webhook` för händelserna:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
3. Sätt Stripe-hemligheterna i Supabase Edge Functions:
   ```bash
   supabase secrets set STRIPE_SECRET_KEY=sk_live_... STRIPE_WEBHOOK_SECRET=whsec_...
   ```

## Koppla Google-inloggning (valfritt)
1. Skapa OAuth 2.0 Client ID (Web application) i Google Cloud Console.
2. Lägg till Authorized Redirect URI: `https://<PROJECT_REF>.supabase.co/auth/v1/callback`.
3. Klistra in Client ID och Client Secret under **Authentication → Providers → Google** i Supabase Dashboard.
