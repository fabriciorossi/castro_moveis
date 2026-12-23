// O que o visitante recebe (endereço /catalogo.js): seções, lojas e produtos que estão no site.
import { inicial, ler, secoes } from '../lib/dados.js';

const noSite = x => !x.fora;

export async function GET() {
  let dados, cache = {
    // Fica pronto na rede da Vercel e é refeito a cada alteração na área da loja (etiqueta "catalogo").
    'Cache-Control': 'public, max-age=0, must-revalidate',
    'Vercel-CDN-Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    'Vercel-Cache-Tag': 'catalogo',
  };
  try { ({ dados } = await ler()); }
  catch (e) { console.error('leitura', e); dados = inicial; cache = { 'Cache-Control': 'no-store' }; } // melhor o catálogo inicial do que um site vazio
  const js = `const SECOES=${JSON.stringify(secoes)};\nconst LOJAS=${JSON.stringify(dados.lojas.filter(noSite))};\nconst CATALOGO=${JSON.stringify(dados.produtos.filter(noSite))};\n`;
  return new Response(js, { headers: { 'Content-Type': 'text/javascript; charset=utf-8', ...cache } });
}
