// Confere tudo o que chega da área da loja antes de gravar.
import { secoes } from './dados.js';

const SELOS = ['', 'Lançamento', 'Mais vendido'];
export class Recusa extends Error {}
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const lista = v => Array.isArray(v) ? v : [];
const apelido = v => String(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'item';
export function novoId(nome, itens) {
  const raiz = apelido(nome); let id = raiz;
  for (let n = 2; itens.some(x => x.id === id); n++) id = `${raiz}-${n}`;
  return id;
}

export function validarProduto(p) {
  const secao = secoes.find(s => s.id === p?.c);
  const r = { n: texto(p?.n, 90), s: texto(p?.s, 60), c: p?.c, t: [], d: texto(p?.d, 160), b: p?.b || '', x: texto(p?.x, 1500), m: [], fotos: lista(p?.fotos) };
  if (!r.n) throw new Recusa('Preencha o nome do produto.');
  if (!secao) throw new Recusa('Escolha uma seção.');
  if (!SELOS.includes(r.b)) throw new Recusa('Escolha um selo da lista.');
  r.t = lista(p.t).filter((k, i, a) => Object.hasOwn(secao.filtros, k) && a.indexOf(k) === i);
  r.m = lista(p.m).slice(0, 15).map(g => [texto(g?.[0], 80), lista(g?.[1]).slice(0, 40).map(i => texto(i, 300)).filter(Boolean)]).filter(g => g[0] && g[1].length);
  if (!r.fotos.length) throw new Recusa('Escolha pelo menos uma foto.');
  if (r.fotos.length > 20) throw new Recusa('Use no máximo 20 fotos por produto.');
  if (!r.fotos.every(f => /^(images\/[a-z]+\/[a-z0-9-]+|foto:[0-9a-f-]{36})$/.test(f))) throw new Recusa('Uma das fotos não foi enviada direito. Tente de novo.');
  for (const k of ['s', 'd', 'b', 'x']) if (!r[k]) delete r[k];
  if (!r.m.length) delete r.m;
  return r;
}
export function validarLoja(l) {
  const r = { nome: texto(l?.nome, 60), endereco: texto(l?.endereco, 120), cidade: texto(l?.cidade, 60), whatsapp: String(l?.whatsapp ?? '').replace(/\D/g, '') };
  if (/^55\d{10,11}$/.test(r.whatsapp)) r.whatsapp = r.whatsapp.slice(2);
  if (!r.nome) throw new Recusa('Preencha o nome da loja.');
  if (!r.endereco || !r.cidade) throw new Recusa('Preencha o endereço e a cidade.');
  if (!/^[1-9]\d{9,10}$/.test(r.whatsapp)) throw new Recusa('Confira o WhatsApp: DDD e número, por exemplo (11) 94508-9550.');
  return r;
}
