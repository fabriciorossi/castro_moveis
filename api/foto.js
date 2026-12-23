// Fotos enviadas pela área da loja: ficam no armazenamento privado e saem por aqui.
import { get, put } from '@vercel/blob';
import { PASTA } from '../lib/dados.js';
import { dentro, json } from '../lib/sessao.js';

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}(-mini)?$/;
const pedido = req => { const id = new URL(req.url).searchParams.get('id') || ''; return ID.test(id) ? `${PASTA}fotos/${id}.jpg` : null; };

export async function GET(req) {
  const arquivo = pedido(req);
  const r = arquivo && await get(arquivo, { access: 'private' });
  if (!r) return new Response('Não encontrada', { status: 404 });
  return new Response(r.stream, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable' } });
}

export async function POST(req) {
  if (!dentro(req)) return json({ erro: 'Entre com a senha da loja.' }, 401);
  const arquivo = pedido(req);
  if (!arquivo) return json({ erro: 'Pedido inválido.' }, 400);
  const dados = Buffer.from(await req.arrayBuffer());
  if (dados.length > 4e6) return json({ erro: 'A foto é grande demais.' }, 413);
  if (dados[0] !== 0xff || dados[1] !== 0xd8) return json({ erro: 'Envie a foto em JPG.' }, 415);
  await put(arquivo, dados, { access: 'private', contentType: 'image/jpeg', addRandomSuffix: false, allowOverwrite: true });
  return json({ ok: true });
}
