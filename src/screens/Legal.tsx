import { Shield, FileText, Mail, Download, Trash2, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { useT } from '../lib/i18n';
import { back, nav } from '../lib/router';
import { Card, Header, Segmented } from '../components/ui';

export default function Legal({ initialTab = 'privacy' }: { initialTab?: 'privacy' | 'terms' }) {
  const t = useT();
  const [tab, setTab] = useState<'privacy' | 'terms'>(initialTab);

  return (
    <div className="pb-10">
      <Header
        title={tab === 'privacy' ? t('Integritetspolicy', 'Privacy Policy') : t('Användarvillkor', 'Terms of Service')}
        onBack={() => back('/settings')}
        large={false}
      />

      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'privacy', label: t('Integritetspolicy', 'Privacy') },
          { value: 'terms', label: t('Användarvillkor', 'Terms') },
        ]}
      />

      <p className="mt-3 text-xs text-muted px-1">
        {t('Senast uppdaterad: 27 december 2026 · Gäller för IRON (webbapp / PWA)', 'Last updated: Dec 27, 2026 · Applies to IRON (web app / PWA)')}
      </p>

      {tab === 'privacy' ? <PrivacyContent /> : <TermsContent />}
    </div>
  );
}

function PrivacyContent() {
  const t = useT();
  return (
    <div className="mt-4 space-y-4 text-sm leading-relaxed">
      <Card>
        <div className="flex items-center gap-2.5 text-accent font-bold">
          <Shield size={18} />
          <h2>{t('1. Personuppgiftsansvarig', '1. Data Controller')}</h2>
        </div>
        <p className="mt-2 text-fg/85">
          {t(
            'IRON drivs av Saymon Solomon Tekeste (Stockholm, Sverige) som personuppgiftsansvarig enligt EU:s dataskyddsförordning (GDPR). Kontaktuppgift för dataskyddsfrågor uppdateras med publik supportadress (t.ex. kontakt@ironapp.se) inför öppen lansering.',
            'IRON is operated by Saymon Solomon Tekeste (Stockholm, Sweden) as data controller under the EU General Data Protection Regulation (GDPR). A dedicated public support email (e.g. kontakt@ironapp.se) will be published before general launch.',
          )}
        </p>
      </Card>

      <Card>
        <h2 className="font-bold text-base">{t('2. Vilka uppgifter vi samlar in', '2. Data we collect')}</h2>
        <ul className="mt-2 space-y-1.5 list-disc pl-5 text-fg/85">
          <li><b>{t('Kontouppgifter:', 'Account details:')}</b> {t('e-postadress, visningsnamn, användarnamn, profilbild, språk- och enhetsval.', 'email address, display name, username, avatar, language and unit settings.')}</li>
          <li><b>{t('Träningsdata:', 'Training data:')}</b> {t('träningspass, övningar, set, vikter, reps, RPE, egna rutiner och personliga rekord.', 'workouts, exercises, sets, weights, reps, RPE, custom routines and personal records.')}</li>
          <li><b>{t('Kropps- och hälsodata:', 'Body & health data:')}</b> {t('längd, kroppsvikt, kroppsmått, kostloggar (kalorier, protein, kosttillskott) och privata progressbilder som du själv väljer att lägga till.', 'height, weight, measurements, nutrition logs (calories, protein, supplements) and private progress photos you choose to upload.')}</li>
          <li><b>{t('Socialt flöde:', 'Social feed:')}</b> {t('delade träningspass, bilder, bildtexter, likes, kommentarer, följningar och inställning för privat/publikt konto.', 'shared workouts, photos, captions, likes, comments, follows and private/public account setting.')}</li>
          <li><b>{t('Prenumerationer:', 'Subscriptions:')}</b> {t('prenumerationsstatus och kund-ID hos Stripe om du väljer IRON Pro. Vi lagrar aldrig kortnummer eller CVC.', 'subscription status and Stripe customer ID if you upgrade to IRON Pro. We never store card numbers or CVC.')}</li>
        </ul>
      </Card>

      <Card>
        <h2 className="font-bold text-base">{t('3. Rättslig grund & syfte', '3. Legal basis & purpose')}</h2>
        <ul className="mt-2 space-y-1.5 list-disc pl-5 text-fg/85">
          <li><b>{t('Fullgörande av avtal (GDPR Art. 6.1 b):', 'Performance of contract (GDPR Art. 6.1(b)):')}</b> {t('för att skapa konto, spara dina pass, synka mellan enheter och leverera IRON Pro.', 'to create your account, save workouts, sync across devices and provide IRON Pro.')}</li>
          <li><b>{t('Samtycke (GDPR Art. 6.1 a & Art. 9.2 a):', 'Consent (GDPR Art. 6.1(a) & Art. 9.2(a)):')}</b> {t('för frivilliga kropps-/hälsouppgifter, progressbilder och social delning. Du styr själv synligheten (Privat konto / Bara vänner / Alla) och kan ta bort uppgifter när som helst.', 'for optional body/health metrics, progress photos and social sharing. You control visibility (Private account / Friends only / Everyone) and may remove data anytime.')}</li>
        </ul>
      </Card>

      <Card>
        <h2 className="font-bold text-base">{t('4. Personuppgiftsbiträden & lagring', '4. Processors & storage')}</h2>
        <p className="mt-2 text-fg/85">
          {t('Vi delar aldrig eller säljer dina uppgifter till annonsörer. För att driva tjänsten använder vi följande betrodda leverantörer:', 'We never sell your data to advertisers. To run the service we use the following trusted providers:')}
        </p>
        <ul className="mt-2 space-y-1.5 list-disc pl-5 text-fg/85">
          <li><b>Supabase</b> – {t('databas, autentisering och krypterad fillagring (progressbilder lagras i en privat bucket som bara ditt konto kan läsa).', 'database, authentication and encrypted file storage (progress photos are stored in a private bucket accessible only to your account).')}</li>
          <li><b>Stripe</b> – {t('säker betalningshantering och prenumerationer för IRON Pro.', 'secure payment processing and subscriptions for IRON Pro.')}</li>
          <li><b>GitHub Pages</b> – {t('distribution av själva webbappen (inga personliga träningsdata lagras där).', 'hosting of the web app bundle (no personal training data is stored there).')}</li>
        </ul>
        <p className="mt-2 text-fg/85">
          {t(
            'I demoläge utan inloggning lagras allt enbart lokalt i din webbläsare (localStorage). För inloggade konton lagras data tills du själv raderar ditt konto. Bokföringsunderlag hos Stripe kan sparas i upp till 7 år enligt svensk bokföringslag.',
            'In demo mode without signing in, all data stays locally in your browser (localStorage). For signed-in accounts, data is kept until you delete your account. Billing records at Stripe may be retained up to 7 years under accounting law.',
          )}
        </p>
      </Card>

      <Card>
        <h2 className="font-bold text-base">{t('5. Dina rättigheter enligt GDPR', '5. Your GDPR rights')}</h2>
        <ul className="mt-2 space-y-2 text-fg/85">
          <li className="flex items-start gap-2">
            <Download size={16} className="mt-0.5 shrink-0 text-accent" />
            <span><b>{t('Registerutdrag & dataportabilitet (Art. 15 & 20):', 'Access & portability (Art. 15 & 20):')}</b> {t('exportera din träningshistorik som CSV direkt under Inställningar → Exportera data (CSV).', 'export your training history as CSV directly under Settings → Export data (CSV).')}</span>
          </li>
          <li className="flex items-start gap-2">
            <FileText size={16} className="mt-0.5 shrink-0 text-accent" />
            <span><b>{t('Rättelse (Art. 16):', 'Rectification (Art. 16):')}</b> {t('ändra profil, kroppsmått och pass när som helst i appen.', 'edit your profile, body entries and workouts anytime in the app.')}</span>
          </li>
          <li className="flex items-start gap-2">
            <Trash2 size={16} className="mt-0.5 shrink-0 text-accent" />
            <span><b>{t('Rätt till radering (Art. 17):', 'Right to erasure (Art. 17):')}</b> {t('radera ditt konto, dina bilder i lagringen och all kopplad data permanent via Inställningar → Radera konto.', 'permanently delete your account, stored photos and all linked data via Settings → Delete account.')}</span>
          </li>
          <li className="flex items-start gap-2">
            <Mail size={16} className="mt-0.5 shrink-0 text-accent" />
            <span><b>{t('Klagomål till tillsynsmyndighet:', 'Complaints:')}</b> {t('du har alltid rätt att lämna klagomål till Integritetsskyddsmyndigheten (IMY) på imy.se.', 'you always have the right to file a complaint with the Swedish Authority for Privacy Protection (IMY) at imy.se.')}</span>
          </li>
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => nav('/settings')} className="inline-flex items-center gap-1.5 rounded-xl bg-fg/[0.07] px-3 py-1.5 text-xs font-semibold">
            {t('Gå till Inställningar', 'Go to Settings')}
          </button>
          <a href="https://www.imy.se" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-fg/[0.07] px-3 py-1.5 text-xs font-semibold">
            IMY.se <ExternalLink size={12} />
          </a>
        </div>
      </Card>
    </div>
  );
}

function TermsContent() {
  const t = useT();
  return (
    <div className="mt-4 space-y-4 text-sm leading-relaxed">
      <Card>
        <div className="flex items-center gap-2.5 text-accent font-bold">
          <FileText size={18} />
          <h2>{t('1. Om tjänsten', '1. About the service')}</h2>
        </div>
        <p className="mt-2 text-fg/85">
          {t(
            'IRON är en digital tränings- och kostlogg för privat bruk. Genom att skapa ett konto eller använda tjänsten godkänner du dessa användarvillkor och vår integritetspolicy. Du måste vara minst 16 år för att skapa ett eget konto i Sverige.',
            'IRON is a digital workout and nutrition log for personal use. By creating an account or using the service you agree to these terms and our privacy policy. You must be at least 16 years old to create an account in Sweden.',
          )}
        </p>
      </Card>

      <Card>
        <h2 className="font-bold text-base">{t('2. Ingen medicinsk rådgivning', '2. Not medical advice')}</h2>
        <p className="mt-2 text-fg/85">
          {t(
            'Träningsprogram, övningsförslag och kalori-/proteinberäkningar i IRON är enbart vägledande verktyg och utgör inte medicinsk rådgivning. All träning sker på eget ansvar – rådfråga läkare eller fysioterapeut vid skador eller hälsoproblem.',
            'Workout programs, exercise suggestions and calorie/protein estimates in IRON are informational tools only and not medical advice. Training is at your own risk – consult a doctor or physiotherapist if you have injuries or health conditions.',
          )}
        </p>
      </Card>

      <Card>
        <h2 className="font-bold text-base">{t('3. Ditt konto & socialt innehåll', '3. Your account & social content')}</h2>
        <p className="mt-2 text-fg/85">
          {t(
            'Du ansvarar för innehållet du delar i flödet (bilder, bildtexter, kommentarer) och att det inte kränker andra eller bryter mot lag. Vi förbehåller oss rätten att ta bort olämpligt innehåll eller stänga av konton som missbrukar tjänsten.',
            'You are responsible for content you share in the feed (photos, captions, comments) and ensuring it respects others and applicable law. We reserve the right to remove abusive content or suspend accounts that misuse the service.',
          )}
        </p>
      </Card>

      <Card>
        <h2 className="font-bold text-base">{t('4. IRON Pro & betalningar', '4. IRON Pro & payments')}</h2>
        <p className="mt-2 text-fg/85">
          {t(
            'IRON Pro är en frivillig prenumeration (månads- eller årsvis) som hanteras säkert via Stripe. Eventuell gratis provperiod övergår automatiskt till betald prenumeration om den inte sägs upp innan provperiodens slut. Du kan avsluta när som helst utan bindningstid – tillgången fortsätter till periodens slut.',
            'IRON Pro is an optional subscription (monthly or yearly) processed securely by Stripe. Any free trial automatically converts to a paid subscription unless cancelled before the trial ends. You may cancel anytime with no lock-in – access continues until the end of the billing period.',
          )}
        </p>
      </Card>

      <Card>
        <h2 className="font-bold text-base">{t('5. Tillgänglighet, ändringar & lagval', '5. Availability, changes & governing law')}</h2>
        <p className="mt-2 text-fg/85">
          {t(
            'Vi strävar efter hög driftsäkerhet och offline-stöd, men tjänsten tillhandahålls i befintligt skick. Vi kan uppdatera dessa villkor vid behov och meddelar större ändringar i appen. Svensk lag gäller för dessa villkor.',
            'We aim for high reliability and offline support, but the service is provided as-is. We may update these terms when needed and will notify you of material changes in the app. Swedish law governs these terms.',
          )}
        </p>
      </Card>
    </div>
  );
}
