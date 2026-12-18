import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const SIMULADO = /@(exemplo\.com\.br|example\.com)$/i;

const marca = `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="width:34px;height:34px;background:#ffffff;border-radius:8px;text-align:center;vertical-align:middle"><span style="display:inline-block;width:20px;height:20px;line-height:20px;border-radius:10px;background:#e10600;color:#ffffff;font-weight:bold;font-size:13px">&#10003;</span></td><td style="padding-left:10px;font:bold 18px Arial,sans-serif;color:#ffffff">Compras<span style="color:#ff5a5a">360</span>JB</td></tr></table>`;
const EMPRESAS: Record<string, { nome: string; logo: string; w: number; h: number }> = {
  AG: { nome: 'ÁGABO', logo: 'logo-agabo.png', w: 70, h: 50 },
  JB: { nome: 'JESBAN', logo: 'logo-jesban.png', w: 82, h: 50 },
};
const SETORES: Record<string, string> = { obra: 'Obras', galpao: 'Galpão', suprimento: 'Suprimento', diretoria: 'Diretoria', financa: 'Finança' };
const empDe = (txt: string) => { const m = String(txt || '').match(/\b(AG|JB)-[A-Z]{2,3}-/); return m ? m[1] : ''; };
const faixaEmpresa = (app: string, emp: string) => { const e = EMPRESAS[emp]; return e ? `<div style="background:#ffffff;padding:10px 18px;border-radius:10px 10px 0 0;border:1px solid #e2e6ef;border-bottom:0"><img src="${app}/${e.logo}" alt="${e.nome}" width="${e.w}" height="${e.h}" style="vertical-align:middle"><span style="font:bold 12px Arial,sans-serif;color:#5a6482;margin-left:10px;vertical-align:middle">${emp} · ${e.nome}</span></div>` : ''; };
const layout = (app: string, titulo: string, corpo: string, botao?: { url: string; txt: string }, emp = '') => `<!doctype html><html><body style="margin:0;background:#f4f6fb;font-family:Arial,sans-serif;color:#0f1730"><div style="max-width:560px;margin:0 auto;padding:24px">${faixaEmpresa(app, emp)}<div style="background:#00139e;padding:12px 18px;border-radius:${EMPRESAS[emp] ? '0' : '10px 10px 0 0'};border-bottom:4px solid #e10600">${marca}</div><div style="background:#fff;padding:22px 18px;border-radius:0 0 10px 10px"><h2 style="margin:0 0 12px;font-size:19px">${titulo}</h2>${corpo}${botao ? `<p style="margin:22px 0"><a href="${botao.url}" style="background:#e10600;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:bold;display:inline-block">${esc(botao.txt)}</a></p><p style="font-size:12px;color:#5a6482">Se o botão não abrir, copie este endereço: ${esc(botao.url)}</p>` : ''}</div><p style="text-align:center;margin:14px 0 0;font-size:11px;color:#5a6482">Mensagem automática do Compras360JB · <img src="${app}/logo-domdevlabs.png" alt="DomDevLabs" width="22" height="21" style="vertical-align:middle"> Desenvolvido por DomDevLabs · domdevlabs@gmail.com</p></div></body></html>`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const jwt = (req.headers.get('Authorization') || '').replace('Bearer ', '');
    const { data: u } = await admin.auth.getUser(jwt);
    const email = (u?.user?.email || '').toLowerCase();
    if (!email) return json({ ok: false, erro: 'nao_autenticado' }, 401);
    const { data: m } = await admin.from('c360_membros').select('papel,ativo').eq('email', email).maybeSingle();
    if (!m || !m.ativo || m.papel === 'consulta') return json({ ok: false, erro: 'sem_permissao' }, 403);

    const body = await req.json();
    const key = Deno.env.get('RESEND_API_KEY');
    const from = Deno.env.get('C360_FROM') || 'Compras360JB <onboarding@resend.dev>';
    const app = (Deno.env.get('C360_APP_URL') || 'https://compras360jb.vercel.app').replace(/\/$/, '');
    const send = async (to: string, subject: string, html: string) => {
      if (!to || SIMULADO.test(to)) return 'simulado';
      if (!key) return 'sem_chave';
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject, html }) });
      if (r.ok) return 'enviado';
      const t = await r.text();
      console.error('resend', r.status, t);
      return 'erro: ' + t.slice(0, 200);
    };

    // cria o acesso de login (sem senha) para membros cadastrados pelo administrador
    if (body.tipo === 'acesso') {
      if (m.papel !== 'admin') return json({ ok: false, erro: 'sem_permissao' }, 403);
      const emails: string[] = (body.emails || []).map((x: string) => String(x).toLowerCase().trim()).filter(Boolean).slice(0, 20);
      const { data: mem } = await admin.from('c360_membros').select('email,ativo').in('email', emails);
      const out: Record<string, string> = {};
      for (const e of emails) {
        const mm = (mem || []).find((x: any) => x.email === e);
        if (!mm || !mm.ativo) { out[e] = 'nao_e_membro'; continue; }
        const { error } = await admin.auth.admin.createUser({ email: e, email_confirm: true });
        out[e] = !error ? 'criado' : (/already|registered|exists/i.test(error.message) ? 'ja_existia' : 'erro: ' + error.message);
      }
      return json({ ok: true, resultado: out });
    }

    if (body.tipo === 'guia') {
      const { data: t } = await admin.from('c360_gt_tokens').select('*').eq('gt_id', String(body.gt_id || '')).maybeSingle();
      if (!t) return json({ ok: false, erro: 'guia_nao_liberada' });
      if (t.usado_em) return json({ ok: false, erro: 'ja_recebida' });
      // cada envio (ou reenvio) do link vale mais 7 dias
      await admin.from('c360_gt_tokens').update({ expira_em: new Date(Date.now() + 7 * 864e5).toISOString() }).eq('token', t.token);
      const s = t.snapshot || {};
      const itens = (s.itens || []).map((i: any) => `<li>${esc(i.qtd)} ${esc(i.un)} — ${esc(i.desc)}</li>`).join('');
      const html = layout(app, `Guia de transporte ${esc(t.gt_num)}: confira o material`, `<p>Olá, ${esc(t.recebedor_nome)}.</p><p>Foi liberado material de <b>${esc(s.origem)}</b> para <b>${esc(s.destino)}</b>${s.veiculo ? ` (veículo ${esc(s.veiculo)})` : ''}. Liberado por ${esc(s.autorizador)}${s.origem === 'Galpão' ? ' (Galpão)' : ''}.</p><ul>${itens}</ul><p>Quando o material chegar, abra o link abaixo, confira item a item e dê o recebido. O link é pessoal, vale 7 dias e só pode ser usado uma vez: sua confirmação fica registrada com data, hora e este e-mail.</p>`, { url: `${app}/receber.html?t=${t.token}`, txt: 'Conferir e dar o recebido' }, empDe(t.gt_num));
      const st = await send(t.recebedor_email, `Guia ${t.gt_num} · material a caminho de ${s.destino}`, html);
      return json({ ok: true, resultado: { [t.recebedor_email]: st } });
    }

    if (body.tipo === 'convite' || body.tipo === 'cobranca') {
      const tokens: string[] = (body.tokens || []).slice(0, 100);
      const { data: cs } = await admin.from('c360_convites').select('*').in('token', tokens);
      const out: Record<string, string> = {};
      for (const c of cs || []) {
        const link = `${app}/portal.html?t=${c.token}`;
        const itens = (c.itens || []).map((i: any) => `<li>${esc(i.desc)} — ${esc(i.qtd)} ${esc(i.un)}</li>`).join('');
        const cob = body.tipo === 'cobranca';
        const html = layout(app, cob ? `Lembrete: cotação ${esc(c.req_num)} aguardando sua proposta` : `Pedido de cotação ${esc(c.req_num)}`,
          `<p>Olá, ${esc(c.forn_nome)}.</p><p>${cob ? 'Ainda não recebemos sua proposta para' : 'Gostaríamos de receber sua proposta para'} <b>${esc(c.titulo)}</b> (obra ${esc(c.obra)}), rodada ${esc(c.rodada)}:</p><ul>${itens}</ul><p>Informe preço unitário, frete, prazo de entrega e condição de pagamento pelo portal. O link é exclusivo da sua empresa e vale até ${new Date(c.expira_em).toLocaleDateString('pt-BR')}.</p>`,
          { url: link, txt: 'Enviar minha proposta' }, empDe(c.req_num));
        out[c.token] = await send(c.forn_email, `${cob ? 'Lembrete — ' : ''}Cotação ${c.req_num} · ${c.titulo}`, html);
        if (cob) await admin.from('c360_convites').update({ cobrancas: (c.cobrancas || 0) + 1 }).eq('token', c.token);
      }
      return json({ ok: true, resultado: out });
    }

    if (body.tipo === 'aviso') {
      const { data: mem } = await admin.from('c360_membros').select('email');
      const { data: us } = await admin.from('c360_registros').select('dados').eq('tipo', 'users');
      // avisos por setor: o servidor acha as pessoas ativas do setor (Obras, Galpão, Suprimento, Diretoria, Finança)
      const setores: string[] = (body.setores || []).map((x: string) => String(x)).filter((x: string) => SETORES[x]);
      const doSetor = (us || []).filter((x: any) => x.dados?.ativo !== false && setores.includes(String(x.dados?.setor || ''))).map((x: any) => String(x.dados?.email || '').toLowerCase()).filter(Boolean);
      const para: string[] = [...new Set([...(body.para || []).map((x: string) => String(x).toLowerCase()), ...doSetor])].slice(0, 50);
      const emp = EMPRESAS[body.empresa] ? body.empresa : empDe(body.assunto);
      const rotulo = setores.length ? `<p style="font-size:12px;color:#5a6482;margin:0 0 10px">Aviso para o setor: <b>${setores.map((x) => SETORES[x]).join(', ')}</b></p>` : '';
      const ok = new Set([...(mem || []).map((x: any) => x.email.toLowerCase()), ...(us || []).map((x: any) => String(x.dados?.email || '').toLowerCase()).filter(Boolean)]);
      const out: Record<string, string> = {};
      for (const to of para) {
        if (!ok.has(to)) { out[to] = 'destinatario_nao_cadastrado'; continue; }
        const html = layout(app, esc(body.assunto), `${rotulo}<p>${esc(body.texto).replace(/\n/g, '<br>')}</p>`, { url: app + (body.rota ? '/#' + String(body.rota).replace(/[^\w-]/g, '') : ''), txt: 'Abrir no Compras360JB' }, emp);
        out[to] = await send(to, `Compras360JB · ${String(body.assunto).slice(0, 120)}`, html);
      }
      return json({ ok: true, resultado: out });
    }
    return json({ ok: false, erro: 'tipo_invalido' }, 400);
  } catch (e) {
    console.error(e);
    return json({ ok: false, erro: String(e) }, 500);
  }
});

