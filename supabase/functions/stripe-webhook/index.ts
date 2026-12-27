// Supabase Edge Function: stripe-webhook
// Tar emot Stripe-händelser och synkar prenumerationsstatus till public.subscriptions & public.profiles.is_pro.
import Stripe from 'npm:stripe@17';
import { createClient } from 'npm:@supabase/supabase-js@2';

const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY') ?? '';
const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '';
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

// Initieras först när Stripe-hemligheterna finns, så funktionen kan deployas innan livebetalning slås på.
const stripe = stripeSecret
  ? new Stripe(stripeSecret, { apiVersion: '2025-02-24.acacia' as Stripe.LatestApiVersion })
  : null;
const cryptoProvider = Stripe.createSubtleCryptoProvider();

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false },
});

function toIso(ts?: number | null): string | null {
  return ts ? new Date(ts * 1000).toISOString() : null;
}

function planFromSub(sub: Stripe.Subscription): 'monthly' | 'yearly' {
  const interval = sub.items?.data?.[0]?.price?.recurring?.interval;
  return interval === 'year' ? 'yearly' : 'monthly';
}

async function resolveUserId(opts: {
  clientReferenceId?: string | null;
  metadataUserId?: string | null;
  customerId?: string | null;
  subscriptionId?: string | null;
}): Promise<string | null> {
  if (opts.clientReferenceId) return opts.clientReferenceId;
  if (opts.metadataUserId) return opts.metadataUserId;
  if (opts.customerId) {
    const { data } = await admin
      .from('subscriptions')
      .select('user_id')
      .eq('stripe_customer_id', opts.customerId)
      .maybeSingle();
    if (data?.user_id) return data.user_id;
  }
  if (opts.subscriptionId) {
    const { data } = await admin
      .from('subscriptions')
      .select('user_id')
      .eq('stripe_subscription_id', opts.subscriptionId)
      .maybeSingle();
    if (data?.user_id) return data.user_id;
  }
  return null;
}

async function upsertSubscription(params: {
  userId: string;
  customerId: string | null;
  subscriptionId: string | null;
  plan: 'monthly' | 'yearly';
  status: string;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
}) {
  const isActive = params.status === 'active' || params.status === 'trialing';
  await admin.from('subscriptions').upsert({
    user_id: params.userId,
    stripe_customer_id: params.customerId,
    stripe_subscription_id: params.subscriptionId,
    plan: params.plan,
    status: params.status,
    trial_ends_at: params.trialEndsAt,
    current_period_end: params.currentPeriodEnd,
    updated_at: new Date().toISOString(),
  });
  await admin
    .from('profiles')
    .update({ is_pro: isActive, updated_at: new Date().toISOString() })
    .eq('user_id', params.userId);
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }
  if (!webhookSecret || !stripe) {
    return new Response('STRIPE_WEBHOOK_SECRET not configured', { status: 503 });
  }

  const signature = req.headers.get('Stripe-Signature');
  if (!signature) {
    return new Response('Missing Stripe-Signature', { status: 400 });
  }

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe!.webhooks.constructEventAsync(
      body,
      signature,
      webhookSecret,
      undefined,
      cryptoProvider,
    );
  } catch (err) {
    return new Response(`Webhook signature verification failed: ${err instanceof Error ? err.message : 'invalid'}`, {
      status: 400,
    });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id ?? null;
        const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id ?? null;
        const userId = await resolveUserId({
          clientReferenceId: session.client_reference_id,
          metadataUserId: session.metadata?.user_id,
          customerId,
          subscriptionId,
        });
        if (!userId) break;

        let plan: 'monthly' | 'yearly' = 'monthly';
        let status = 'active';
        let trialEndsAt: string | null = null;
        let currentPeriodEnd: string | null = null;

        if (subscriptionId && stripeSecret) {
          const sub = await stripe!.subscriptions.retrieve(subscriptionId);
          plan = planFromSub(sub);
          status = sub.status;
          trialEndsAt = toIso(sub.trial_end);
          currentPeriodEnd = toIso(sub.current_period_end);
        }

        await upsertSubscription({
          userId,
          customerId,
          subscriptionId,
          plan,
          status,
          trialEndsAt,
          currentPeriodEnd,
        });
        break;
      }

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id ?? null;
        const userId = await resolveUserId({
          metadataUserId: sub.metadata?.user_id,
          customerId,
          subscriptionId: sub.id,
        });
        if (!userId) break;

        await upsertSubscription({
          userId,
          customerId,
          subscriptionId: sub.id,
          plan: planFromSub(sub),
          status: event.type === 'customer.subscription.deleted' ? 'canceled' : sub.status,
          trialEndsAt: toIso(sub.trial_end),
          currentPeriodEnd: toIso(sub.current_period_end),
        });
        break;
      }

      default:
        break;
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Handler error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
