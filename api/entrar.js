import { confere, criar, dentro, encerrar, json, temSenha } from '../lib/sessao.js';

export const GET = req => json({ dentro: dentro(req) });
export async function POST(req) {
  if (!temSenha()) return json({ erro: 'A senha da loja ainda não foi definida na hospedagem.' }, 503);
  const { senha } = await req.json().catch(() => ({}));
  if (!confere(senha ?? '')) {
    await new Promise(ok => setTimeout(ok, 1200)); // atrasa quem tenta adivinhar
    return json({ erro: 'Senha incorreta.' }, 403);
  }
  return json({ dentro: true }, 200, { 'Set-Cookie': criar() });
}
export const DELETE = () => json({ dentro: false }, 200, { 'Set-Cookie': encerrar() });
