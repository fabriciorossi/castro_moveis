// Guarda produtos e lojas num arquivo só, no armazenamento privado do projeto (Vercel Blob).
import { readFileSync } from 'node:fs';
import { del, get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { dangerouslyDeleteByTag } from '@vercel/functions';

// Cópias de teste do site (preview) usam outra pasta, para nunca mexer nos dados de verdade.
export const PASTA = process.env.VERCEL_ENV === 'production' ? '' : 'teste/';
const ARQUIVO = PASTA + 'dados.json';
const abrir = nome => JSON.parse(readFileSync(new URL(`../dados/${nome}.json`, import.meta.url), 'utf8'));
export const secoes = abrir('secoes');
export const inicial = { produtos: abrir('produtos'), lojas: abrir('lojas') };

export async function ler() {
  // Sem compressão: comprimido, o arquivo volta com a versão marcada como W/"...", que a gravação não aceita.
  const r = await get(ARQUIVO, { access: 'private', useCache: false, headers: { 'accept-encoding': 'identity' } });
  if (!r) return { dados: structuredClone(inicial), etag: null }; // primeira vez: catálogo inicial
  return { dados: JSON.parse(await new Response(r.stream).text()), etag: r.blob.etag.replace(/^W\//, '') };
}

const enviadas = d => new Set(d.produtos.flatMap(p => p.fotos).filter(f => f.startsWith('foto:')));
export const arquivosDaFoto = id => [`${PASTA}fotos/${id}.jpg`, `${PASTA}fotos/${id}-mini.jpg`];

// Lê, altera e grava só se ninguém mexeu no meio; senão tenta de novo com os dados novos.
export async function alterar(mudar) {
  for (let i = 0; i < 6; i++) {
    if (i) await new Promise(ok => setTimeout(ok, 80 * i + Math.random() * 120));
    const { dados, etag } = await ler();
    const antes = enviadas(dados);
    const resposta = mudar(dados);
    try {
      await put(ARQUIVO, JSON.stringify(dados), {
        access: 'private', contentType: 'application/json', addRandomSuffix: false,
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      });
    } catch (e) {
      const disputa = e instanceof BlobPreconditionFailedError || (!etag && /already exists/i.test(e.message));
      if (!disputa) throw e;
      continue;
    }
    // Daqui para baixo a alteração já está salva: uma falha não pode virar "não consegui salvar".
    try { await dangerouslyDeleteByTag('catalogo'); } catch (e) { console.error('cache', e); }
    const depois = enviadas(dados), sobras = [...antes].filter(f => !depois.has(f));
    if (sobras.length) await del(sobras.flatMap(f => arquivosDaFoto(f.slice(5)))).catch(e => console.error('fotos', e));
    return { ...resposta, ...dados };
  }
  throw new Error('disputa');
}
