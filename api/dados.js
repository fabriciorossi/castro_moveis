// Área da loja: lista tudo e recebe as alterações de produtos e lojas.
import { alterar, ler, secoes } from '../lib/dados.js';
import { dentro, json } from '../lib/sessao.js';
import { novoId, Recusa, validarLoja, validarProduto } from '../lib/validar.js';

const TIPOS = {
  produto: { lista: 'produtos', validar: validarProduto, nome: p => p.n, sumiu: 'Este produto não existe mais.', entrada: 'unshift' }, // novidades primeiro
  loja: { lista: 'lojas', validar: validarLoja, nome: l => l.nome, sumiu: 'Esta loja não existe mais.', entrada: 'push' },
};
// "fora" marca o que foi excluído do site: pode voltar, ou ser apagado de vez.
const ACOES = {
  salvar(itens, i, tipo, c) {
    const item = tipo.validar(c.item);
    if (i < 0) { const id = novoId(tipo.nome(item), itens); itens[tipo.entrada]({ id, ...item }); return { id }; }
    itens[i] = { id: c.id, ...item, ...(itens[i].fora ? { fora: 1 } : {}) };
    return { id: c.id };
  },
  excluir(itens, i, tipo) {
    if (tipo === TIPOS.loja && !itens.some((l, k) => k !== i && !l.fora)) throw new Recusa('O site precisa de pelo menos uma loja.');
    itens[i].fora = 1;
  },
  restaurar(itens, i) { delete itens[i].fora; },
  apagar(itens, i) {
    if (!itens[i].fora) throw new Recusa('Exclua do site antes de apagar.');
    itens.splice(i, 1);
  },
};

export async function GET(req) {
  if (!dentro(req)) return json({ erro: 'Entre com a senha da loja.' }, 401);
  try { return json({ secoes, ...(await ler()).dados }); }
  catch (e) { console.error(e); return json({ erro: 'Não consegui abrir os produtos. Tente de novo.' }, 500); }
}

export async function POST(req) {
  if (!dentro(req)) return json({ erro: 'Entre com a senha da loja.' }, 401);
  const c = await req.json().catch(() => null);
  const acao = c && Object.hasOwn(ACOES, c.acao) && ACOES[c.acao], tipo = c && Object.hasOwn(TIPOS, c.tipo) && TIPOS[c.tipo];
  if (!acao || !tipo) return json({ erro: 'Pedido inválido.' }, 400);
  try {
    return json(await alterar(d => {
      const itens = d[tipo.lista], i = c.id ? itens.findIndex(x => x.id === c.id) : -1;
      if (i < 0 && (c.id || c.acao !== 'salvar')) throw new Recusa(tipo.sumiu);
      return acao(itens, i, tipo, c) || {};
    }));
  }
  catch (e) {
    if (e instanceof Recusa) return json({ erro: e.message }, 400);
    console.error(e);
    if (e.message === 'disputa') return json({ erro: 'A lista mudou enquanto você salvava. Tente de novo.' }, 409);
    return json({ erro: 'Não consegui salvar. Tente de novo.' }, 500);
  }
}
