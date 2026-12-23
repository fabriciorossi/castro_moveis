// Senha única da loja, na variável SENHA_ADMIN do projeto na Vercel. Sem ela, ninguém entra.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const DIAS = 30;
const resumo = v => createHash('sha256').update(String(v)).digest();
const senha = () => process.env.SENHA_ADMIN || '';
const assinar = v => createHmac('sha256', resumo('castro:' + senha())).update(v).digest('hex');

export const temSenha = () => senha().length >= 8;
export const confere = v => temSenha() && timingSafeEqual(resumo(v), resumo(senha()));
export const criar = () => {
  const fim = String(Date.now() + DIAS * 864e5);
  return `castro=${fim}.${assinar(fim)}; Path=/; Max-Age=${DIAS * 86400}; HttpOnly; Secure; SameSite=Strict`;
};
export const encerrar = () => 'castro=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict';
export function dentro(req) {
  if (!temSenha()) return false;
  const [fim, marca] = (/(?:^|;\s*)castro=([^;]+)/.exec(req.headers.get('cookie') || '')?.[1] || '').split('.');
  if (!fim || !marca || !(Number(fim) > Date.now())) return false;
  return timingSafeEqual(resumo(marca), resumo(assinar(fim)));
}
export const json = (corpo, status = 200, extra = {}) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });
