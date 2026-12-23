// Só existe nesta cópia de teste. Usa a pasta teste/ do armazenamento.
import { randomUUID } from 'node:crypto';
import { del, list } from '@vercel/blob';
export async function GET(req) {
  if (process.env.VERCEL_ENV === 'production') return new Response('não', { status: 404 });
  const r = {}; const antes = process.env.SENHA_ADMIN;
  process.env.SENHA_ADMIN = randomUUID();
  try {
    const [ent, dad, fot] = await Promise.all([import('./entrar.js'), import('./dados.js'), import('./foto.js')]);
    const e = await ent.POST(new Request('https://x/api/entrar', { method: 'POST', body: JSON.stringify({ senha: process.env.SENHA_ADMIN }) }));
    const cookie = e.headers.get('set-cookie').split(';')[0]; r.entrar = e.status;
    const f = async b => { const q = await dad.POST(new Request('https://x/api/dados', { method: 'POST', headers: { cookie }, body: JSON.stringify(b) })); const c = await q.json(); return { s: q.status, erro: c.erro, id: c.id, produtos: c.produtos?.filter(p => !p.fora).length, lojas: c.lojas?.filter(p => !p.fora).length }; };
    const passo = new URL(req.url).searchParams.get('passo');
    if (passo === 'gravar') {
      const id = randomUUID(), jpg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==', 'base64');
      r.foto = [];
      for (const x of [id, id + '-mini']) r.foto.push((await fot.POST(new Request('https://x/api/foto?id=' + x, { method: 'POST', headers: { cookie }, body: jpg }))).status);
      r.fotoId = id;
      r.produto = await f({ acao: 'salvar', tipo: 'produto', item: { n: 'Produto Teste', c: 'sofas', t: ['ret'], fotos: ['foto:' + id] } });
      r.loja = await f({ acao: 'salvar', tipo: 'loja', item: { nome: 'Loja Teste', endereco: 'Rua A, 1', cidade: 'Santos/SP', whatsapp: '13999999999' } });
      r.juntos = await Promise.all(['sofa-city', 'mesa-eva', 'poltrona-lia'].map(id => f({ acao: 'excluir', tipo: 'produto', id })));
    }
    if (passo === 'apagar') {
      r.excluir = await f({ acao: 'excluir', tipo: 'produto', id: 'produto-teste' });
      r.apagar = await f({ acao: 'apagar', tipo: 'produto', id: 'produto-teste' });
    }
    if (passo === 'limpar') { const { blobs } = await list({ prefix: 'teste/' }); if (blobs.length) await del(blobs.map(b => b.url)); r.limpos = blobs.length; }
    r.guardados = (await list()).blobs.map(b => b.pathname);
  } catch (e) { r.falha = e.message; }
  if (antes === undefined) delete process.env.SENHA_ADMIN; else process.env.SENHA_ADMIN = antes;
  return Response.json(r, { headers: { 'Cache-Control': 'no-store' } });
}
