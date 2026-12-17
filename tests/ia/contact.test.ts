import { describe, expect, test, vi } from 'vitest';
import { handleContact, type ContactDeps } from '../../netlify/lib/contact/handler';
import { escapeHtml, ownerEmail } from '../../netlify/lib/contact/email';
import { validateContact } from '../../netlify/lib/contact/validate';
import { createRateLimiter } from '../../netlify/lib/ia/rateLimit';

const valid = {
  name: 'Ana Pérez',
  email: 'Ana@Correo.com',
  phone: '+57 (300) 123-4567',
  subject: 'Desarrollo de Páginas Web & Software Web',
  message: 'Hola, quiero una página.',
  consent: true,
  policyVersion: '9 de diciembre de 2026',
};

describe('validateContact', () => {
  test('acepta un mensaje válido y normaliza el correo', () => {
    const r = validateContact(valid);
    expect(r.ok).toBe(true);
    expect(r.data?.email).toBe('ana@correo.com');
  });

  test('rechaza campos fuera de límite y correos malos', () => {
    const r = validateContact({ ...valid, name: 'A', email: 'no-es-correo', message: 'x'.repeat(3001) });
    expect(r.ok).toBe(false);
    expect(r.issues?.map((i) => i.campo).sort()).toEqual(['email', 'message', 'name']);
  });

  test('exige la autorización de datos', () => {
    expect(validateContact({ ...valid, consent: false }).ok).toBe(false);
    expect(validateContact({ ...valid, consent: 'true' }).ok).toBe(false);
  });

  test('quita saltos de línea del nombre y el asunto (inyección de cabeceras)', () => {
    const r = validateContact({ ...valid, subject: 'Hola\r\nBcc: x@y.com', name: 'Ana\nPérez' });
    expect(r.data?.subject).toBe('Hola Bcc: x@y.com');
    expect(r.data?.name).toBe('Ana Pérez');
  });

  test('limpia el teléfono y rechaza lo que no es objeto', () => {
    expect(validateContact({ ...valid, phone: 'abc 300<script>' }).data?.phone).toBe('300');
    expect(validateContact(null).ok).toBe(false);
    expect(validateContact([]).ok).toBe(false);
    expect(validateContact({ ...valid, name: 123 }).ok).toBe(false);
  });
});

describe('correos', () => {
  test('escapan el HTML que escribe el visitante', () => {
    expect(escapeHtml('<img src=x onerror="a">')).not.toContain('<');
    const r = validateContact({ ...valid, message: '<script>alert(1)</script>' });
    expect(ownerEmail(r.data!, 'ATLAS-1').html).not.toContain('<script>');
  });
});

const env = {
  RESEND_API_KEY: 're_test',
  CONTACT_TO_EMAIL: 'dueno@example.com',
  SUPABASE_URL: 'https://proyecto.supabase.co',
  SUPABASE_SECRET_KEY: 'sb_secret_test',
};

const makeDeps = (over: Partial<ContactDeps> = {}, fetchImpl?: typeof fetch): ContactDeps => ({
  env,
  fetchImpl: fetchImpl ?? (vi.fn(async () => new Response('{}', { status: 200 })) as unknown as typeof fetch),
  allow: createRateLimiter(3, 60_000),
  allowGlobal: createRateLimiter(30, 60_000),
  now: () => 1000,
  ...over,
});

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://sitio.test/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://sitio.test', 'x-nf-client-connection-ip': '1.2.3.4', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

describe('handleContact', () => {
  test('guarda en Supabase y envía el correo al dueño con Reply-To al cliente', async () => {
    const fetchImpl = vi.fn(async (..._args: unknown[]) => new Response("{}", { status: 200 }));
    const res = await handleContact(post(valid), makeDeps({}, fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ticket_id).toMatch(/^ATLAS-[0-9A-F]{8}$/);
    const urls = fetchImpl.mock.calls.map((c) => c[0]);
    expect(urls).toContain('https://proyecto.supabase.co/rest/v1/contact_messages');
    expect(urls).toContain('https://api.resend.com/emails');
    const resend = fetchImpl.mock.calls.find((c) => c[0] === 'https://api.resend.com/emails')![1] as RequestInit;
    const sent = JSON.parse(resend.body as string);
    expect(sent.to).toEqual(['dueno@example.com']);
    expect(sent.reply_to).toBe('ana@correo.com');
    // Sin CONTACT_FROM_EMAIL no hay confirmación al cliente.
    expect(fetchImpl.mock.calls.filter((c) => c[0] === 'https://api.resend.com/emails')).toHaveLength(1);
  });

  const TOKEN = 'aaa.bbb.ccc';
  const authFetch = (user: unknown) =>
    vi.fn(async (...args: unknown[]) =>
      String(args[0]).endsWith('/auth/v1/user') ? new Response(JSON.stringify(user), { status: user ? 200 : 401 }) : new Response('{}', { status: 200 }),
    );
  const withToken = (body: unknown) => {
    const r = post(body);
    const headers = new Headers(r.headers);
    headers.set('authorization', `Bearer ${TOKEN}`);
    return new Request(r.url, { method: 'POST', headers, body: JSON.stringify(body) });
  };
  const fromEnv = { ...env, CONTACT_FROM_EMAIL: 'contacto@dominio.com', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x' };
  const resendCalls = (f: ReturnType<typeof vi.fn>) => f.mock.calls.filter((c) => c[0] === 'https://api.resend.com/emails');

  test('confirma al cliente solo si su cuenta comprobó ese mismo correo', async () => {
    const fetchImpl = authFetch({ email: 'ana@correo.com', email_confirmed_at: '2026-01-01' });
    const res = await handleContact(withToken(valid), makeDeps({ env: fromEnv }, fetchImpl as unknown as typeof fetch));
    expect((await res.json()).confirmacion_enviada).toBe(true);
    expect(resendCalls(fetchImpl)).toHaveLength(2);
  });

  test('sin sesión no manda correos a la dirección escrita (no sirve contra un tercero)', async () => {
    const fetchImpl = authFetch(null);
    const res = await handleContact(post(valid), makeDeps({ env: fromEnv }, fetchImpl as unknown as typeof fetch));
    expect((await res.json()).confirmacion_enviada).toBe(false);
    expect(resendCalls(fetchImpl)).toHaveLength(1);
  });

  test('con sesión de otro correo, o sin confirmar, tampoco confirma', async () => {
    for (const user of [{ email: 'otra@correo.com', email_confirmed_at: '2026-01-01' }, { email: 'ana@correo.com', email_confirmed_at: null }]) {
      const fetchImpl = authFetch(user);
      const res = await handleContact(withToken(valid), makeDeps({ env: fromEnv }, fetchImpl as unknown as typeof fetch));
      expect((await res.json()).confirmacion_enviada).toBe(false);
      expect(resendCalls(fetchImpl)).toHaveLength(1);
    }
  });

  test('el campo trampa responde bien pero no envía nada', async () => {
    const fetchImpl = vi.fn();
    const res = await handleContact(post({ ...valid, website: 'http://spam' }), makeDeps({}, fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(200);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test('valida en el servidor (422) sin llamar a servicios externos', async () => {
    const fetchImpl = vi.fn();
    const res = await handleContact(post({ ...valid, email: 'mal' }), makeDeps({}, fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(422);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test('limita por IP (429 al cuarto mensaje)', async () => {
    const deps = makeDeps();
    for (let i = 0; i < 3; i++) expect((await handleContact(post(valid), deps)).status).toBe(200);
    expect((await handleContact(post(valid), deps)).status).toBe(429);
    // Otra IP no se ve afectada.
    expect((await handleContact(post(valid, { 'x-nf-client-connection-ip': '9.9.9.9' }), deps)).status).toBe(200);
  });

  test('rechaza origen ajeno, método, tipo y cuerpos enormes o rotos', async () => {
    expect((await handleContact(post(valid, { Origin: 'https://malo.test' }), makeDeps())).status).toBe(403);
    expect((await handleContact(new Request('https://sitio.test/api/contact'), makeDeps())).status).toBe(405);
    expect((await handleContact(post(valid, { 'Content-Type': 'text/plain' }), makeDeps())).status).toBe(415);
    expect((await handleContact(post('x'.repeat(20_000)), makeDeps())).status).toBe(413);
    expect((await handleContact(post('{no json'), makeDeps())).status).toBe(400);
  });

  test('sin configuración responde 503; si todo falla, 502', async () => {
    expect((await handleContact(post(valid), makeDeps({ env: {} }))).status).toBe(503);
    const fail = vi.fn(async () => new Response('{}', { status: 500 }));
    expect((await handleContact(post(valid), makeDeps({}, fail as unknown as typeof fetch))).status).toBe(502);
  });

  test('si solo falla Resend pero se guardó, el mensaje cuenta como recibido', async () => {
    const fetchImpl = vi.fn(async (url: unknown, ..._rest: unknown[]) => new Response('{}', { status: String(url).includes('resend') ? 500 : 201 }));
    expect((await handleContact(post(valid), makeDeps({}, fetchImpl as unknown as typeof fetch))).status).toBe(200);
  });
});
