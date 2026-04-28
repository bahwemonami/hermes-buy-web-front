/** Données factices pour l’aperçu Netlify (publicDemo) — pas d’API réelle. */

export const DEMO_HERMES_ID = '11111111-1111-4111-8111-111111111111';
export const DEMO_MAIL_ID = '22222222-2222-4222-8222-222222222222';
export const DEMO_PROXY_ID = '33333333-3333-4333-8333-333333333333';
export const DEMO_PAYMENT_ID = '44444444-4444-4444-8444-444444444444';
export const DEMO_CAMPAIGN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

function isoDaysAgo(days: number, hour = 14): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, (days * 7) % 60, 0, 0);
  return d.toISOString();
}

export function demoMetricsSummary(): Record<string, unknown> {
  return {
    server_time_utc: new Date().toISOString(),
    campaigns_total: 3,
    instances_total: 9,
    events_total: 1247,
    config_version: 7,
  };
}

/** Évènements tableau + graphiques — champs utilisés par le front. */
export function demoEventsList(count = 40): Record<string, unknown>[] {
  const types = ['info', 'campaign', 'payment', 'auth', 'checkout'];
  const levels = ['info', 'warn', 'error'];
  const out: Record<string, unknown>[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      id: `evt-${1000 + i}`,
      type: types[i % types.length],
      event_type: types[i % types.length],
      level: levels[i % levels.length],
      message: `Événement démo ${i + 1} — comportement hors ligne`,
      campaign_id: i % 4 === 0 ? DEMO_CAMPAIGN_ID : null,
      created_at: isoDaysAgo(i % 7, 8 + (i % 12)),
      payload:
        i % 5 === 0
          ? { demo: true, index: i }
          : {},
    });
  }
  return out;
}

/** Format attendu par la liste campagnes (logs événements). */
export interface DemoDashboardEvent {
  id?: string;
  created_at: string | null;
  level: string;
  type: string;
  message: string;
  payload?: Record<string, unknown> | null;
}

export function demoDashboardEvents(): DemoDashboardEvent[] {
  const base = demoEventsList(25);
  return base.map((e, i) => ({
    id: String(e['id'] ?? `d-${i}`),
    created_at: (e['created_at'] as string) ?? null,
    level: String(e['level'] ?? 'info'),
    type: String(e['type'] ?? 'demo'),
    message: String(e['message'] ?? ''),
    payload: (e['payload'] as Record<string, unknown>) ?? {},
  }));
}

export function demoCampaigns(): Record<string, unknown>[] {
  return [
    {
      id: DEMO_CAMPAIGN_ID,
      name: 'Campagne showroom (démo)',
      status: 'paused',
      start_at: isoDaysAgo(1, 10),
      end_at: isoDaysAgo(-2, 20),
      timezone: 'Europe/Paris',
    },
    {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      name: 'Picotin automatique — maquette',
      status: 'running',
      start_at: isoDaysAgo(0, 9),
      end_at: isoDaysAgo(-1, 18),
      timezone: 'Europe/Paris',
    },
  ];
}

export function demoProfilesHermes(): Record<string, unknown>[] {
  return [
    {
      id: DEMO_HERMES_ID,
      label: 'Profil Hermès — démo',
      email_masked: 'o***ier@**.com',
    },
    {
      id: '55555555-5555-4555-8555-555555555555',
      label: 'Secondaire (factice)',
      email_masked: 'c***nt@**.fr',
    },
  ];
}

export function demoHermesEdit(id: string): Record<string, unknown> {
  return {
    id,
    label: id === DEMO_HERMES_ID ? 'Profil Hermès — démo' : 'Profil fictif',
    email: `demo.${id.slice(0, 8)}@example.com`,
    country_code: 'FR',
    language_code: 'fr',
    base_url: 'https://www.hermes.com/fr/fr/',
    operator_notes: 'Données de démo — non connectées au backend.',
    shipping: {
      civility: 'M.',
      given_name: 'Alex',
      family_name: 'Démo',
      line1: '12 rue exemple',
      line2: '',
      postal_code: '75001',
      city: 'Paris',
      country: 'FR',
      phone: '+33123456789',
      first_name: 'Alex',
      last_name: 'Démo',
    },
    password_policy: '(non utilisé en démo)',
  };
}

export function demoMailRows(): Record<string, unknown>[] {
  return [
    {
      id: DEMO_MAIL_ID,
      label: 'IMAP générique — démo',
      provider_type: 'imap_generic',
    },
    {
      id: '66666666-6666-4666-8666-666666666666',
      label: 'Boîte test (factice)',
      provider_type: 'gmail_app_password',
    },
  ];
}

export function demoMailEdit(id: string): Record<string, unknown> {
  return {
    id,
    label: 'IMAP générique — démo',
    provider_type: 'imap_generic',
    imap_host: 'imap.example.com',
    imap_port: 993,
    imap_username: 'demo-user',
    imap_mailbox: 'INBOX',
    allowed_senders: ['noreply@example.com'],
    subject_filters: ['Hermès'],
    has_imap_secret: true,
  };
}

export function demoProxyRows(): Record<string, unknown>[] {
  return [
    {
      id: DEMO_PROXY_ID,
      label: 'Sans proxy — démo',
      enabled: true,
      scheme: 'http',
      host: '',
      port: null,
      has_auth: false,
    },
    {
      id: '77777777-7777-4777-8777-777777777777',
      label: 'Proxy résidentiel (maquette)',
      enabled: false,
      scheme: 'https',
      host: 'proxy.example.net',
      port: 8443,
      has_auth: true,
    },
  ];
}

export function demoProxyEdit(id: string): Record<string, unknown> {
  const row = demoProxyRows().find((r) => r['id'] === id) ?? demoProxyRows()[0];
  return {
    id: row['id'],
    label: row['label'],
    enabled: !!row['enabled'],
    scheme: row['scheme'],
    host: row['host'],
    port: row['port'],
    username: '',
    bypass_domains: ['localhost'],
    connect_timeout_ms: 15000,
    has_password: false,
  };
}

export function demoPaymentFallback(): Record<string, unknown>[] {
  return [
    {
      id: DEMO_PAYMENT_ID,
      label: 'Carte showroom (factice)',
      hermes_profile_id: DEMO_HERMES_ID,
    },
  ];
}

export function demoSettingsGlobal(): Record<string, unknown> {
  return {
    default_timezone: 'Europe/Paris',
    default_3ds_timeout_minutes: 10,
    session_ttl_minutes: 120,
    telegram_chat_id: '',
    has_telegram_bot_token: false,
  };
}

export function demoWorkerLogs(campaignId: string): Record<string, unknown> {
  return {
    campaign_id: campaignId,
    instances: [
      {
        instance_id: `inst-demo-1-${campaignId.slice(0, 8)}`,
        path: '/var/log/demo/worker-a.log',
        exists: true,
        tail:
          `[${new Date().toISOString()}] worker démo — aucun service réel\n` +
          `[${new Date().toISOString()}] lignes fictives pour l’UI`,
        size_bytes: 2048,
      },
    ],
  };
}
