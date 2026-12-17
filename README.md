# IRON – Premium gymlogg (PWA)

**Live:** https://ffh4nrv2kv-ops.github.io/iron-app/

IRON är en svensk gymtracker i App Store-klass: logga set på sekunder, följ smarta program, se dina framsteg och håll streaken vid liv. Installera den på iPhone via **Dela → Lägg till på hemskärmen**.

## Funktioner
- **Livepass**: set på 1–2 tryck, settyper (uppvärmning/arbetsset/dropset/failure), RPE, "Förra gången", förslag på progression, automatisk vilotimer (ljud + vibration, −15/+15/hoppa över), supersets, anteckningar, svep för att klarmarkera/ta bort, plattkalkylator och 1RM-kalkylator, avslutningsskärm med konfetti och delbart sammanfattningskort (PNG).
- **321 övningar** med svenska namn, muskelgrupper, utrustning, instruktioner, formtips och muskelkarta. Sök, filter, favoriter, egna övningar.
- **Rutiner & mappar**, färdiga program (PPL, Över/Under, Helkropp, 5/3/1, Starting Strength, Hemmaträning) och en **smart programgenerator**.
- **Framsteg**: grafer per övning (uppskattat 1RM, max vikt, volym), PR-tavla med historik, muskelkarta fram/bak, träningskalender, vecko- och månadsrapporter.
- **Kropp**: vikt, fettprocent, mått och progressbilder med jämförelse sida vid sida.
- **Kost lite**: kalori- och proteinmål efter mål, snabbloggning, proteinring, kreatin och tillskott med påminnelser.
- **Gemenskap**: streaks, märken, veckoutmaningar, följ vänner, flöde med gilla & kommentarer, topplistor.
- **Notiser**, **inställningar** (kg/lbs, standardvila, svenska/engelska, mörkt/ljust tema, CSV-export, radera konto) och **IRON Pro**-paywall med Stripe testläge.
- Offline-först: allt sparas lokalt och köas för synk till Supabase.

## Teknik
React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion + Recharts + Lucide. Supabase (Auth, Postgres med RLS, Storage, Realtime). Service worker för offline.

## Kom igång lokalt
```bash
npm install
npm run dev
```

## Koppla Supabase (valfritt)
1. Skapa ett projekt på supabase.com och kör `supabase/schema.sql` i SQL Editor.
2. Aktivera e-post (magic link) och Google under Authentication → Providers. Lägg till `https://ffh4nrv2kv-ops.github.io/iron-app/` som Redirect URL.
3. Lägg in `VITE_SUPABASE_URL` och `VITE_SUPABASE_ANON_KEY` som GitHub Actions-secrets (eller i `.env.local`). Utan nycklar körs appen i demoläge med lokal lagring.

## Stripe (valfritt)
Skapa Payment Links i Stripe (testläge) och lägg in `VITE_STRIPE_PAYMENT_LINK_MONTHLY` / `VITE_STRIPE_PAYMENT_LINK_YEARLY`. Utan dessa används den inbyggda testkassan (kort 4242 4242 4242 4242).

Bilder: Unsplash (gratis licens).
