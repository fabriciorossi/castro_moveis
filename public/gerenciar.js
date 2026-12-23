/* Área da loja. A senha é conferida no servidor (pasta api), nunca aqui. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const simples = v => String(v ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const telefone = n => n.replace(/^(\d\d)(\d{4,5})(\d{4})$/, '($1) $2-$3');
const tela = $('#tela');
let dados = null;
const visao = { tipo: 'produto', fora: false, q: '', secao: '' };
const TIPOS = {
  produto: { lista: 'produtos', nome: p => p.n, abas: ['No site', 'Excluídos'], saiu: 'saiu do site.', voltou: 'voltou ao site.' },
  loja: { lista: 'lojas', nome: l => l.nome, abas: ['No site', 'Excluídas'], saiu: 'saiu do site.', voltou: 'voltou ao site.' },
};

/* ---------- servidor ---------- */
async function pedir(url, opcoes = {}) {
  let r;
  try { r = await fetch(url, opcoes); } catch { throw new Error('Sem conexão. Nada foi alterado, tente de novo.'); }
  const corpo = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Error('Sua sessão terminou. Recarregue a página e entre de novo.');
  if (!r.ok) throw new Error(corpo.erro || 'Não consegui salvar. Tente de novo.');
  return corpo;
}
const enviarJson = (url, corpo) => pedir(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
async function alterar(acao, tipo, id, item) {
  const r = await enviarJson('/api/dados', { acao, tipo, id, item });
  dados.produtos = r.produtos; dados.lojas = r.lojas;
  desenharLinhas();
  return r.id;
}

/* ---------- entrada ---------- */
async function abrir() {
  const { dentro } = await pedir('/api/entrar');
  $('#sair').hidden = !dentro;
  if (!dentro) return telaSenha();
  dados = await pedir('/api/dados');
  telaPainel();
}
function telaSenha() {
  tela.innerHTML = `<form class="entrada"><h1>Área da loja</h1><p>Digite a senha para alterar os produtos e as lojas do site.</p>
    <input type="text" name="username" value="castro-moveis" autocomplete="username" hidden>
    <input type="password" id="senha" aria-label="Senha" autocomplete="current-password" required><p class="erro" role="alert"></p><button class="botao">Entrar</button></form>`;
  $('#senha').focus();
  $('form', tela).onsubmit = async e => {
    e.preventDefault();
    const b = $('button', tela), erro = $('.erro', tela);
    b.disabled = true; erro.textContent = '';
    try { await enviarJson('/api/entrar', { senha: $('#senha').value }); await abrir(); }
    catch (err) { erro.textContent = err.message; b.disabled = false; }
  };
}
$('#sair').onclick = () => pedir('/api/entrar', { method: 'DELETE' }).then(() => location.reload()).catch(e => avisar(e.message));

/* ---------- listas ---------- */
function telaPainel() {
  const p = visao.tipo === 'produto';
  tela.innerHTML = `<div class="abas-principais" role="tablist"><button type="button" role="tab" data-tipo="produto" aria-selected="${p}">Produtos</button><button type="button" role="tab" data-tipo="loja" aria-selected="${!p}">Lojas</button></div>
    ${p ? `<div class="barra"><input type="search" id="q" placeholder="Buscar produto" aria-label="Buscar produto" autocomplete="off" value="${esc(visao.q)}">
      <select id="secao" aria-label="Seção"><option value="">Todas as seções</option>${dados.secoes.map(s => `<option value="${s.id}"${s.id === visao.secao ? ' selected' : ''}>${esc(s.nome)}</option>`).join('')}</select>
      <button type="button" class="botao" data-novo>Adicionar produto</button></div>`
    : '<div class="barra so"><button type="button" class="botao" data-novo>Adicionar loja</button></div>'}
    <div class="abas" role="tablist"><button type="button" role="tab" data-fora=""></button><button type="button" role="tab" data-fora="1"></button></div><div id="linhas"></div>`;
  desenharLinhas();
}
function desenharLinhas() {
  const alvo = $('#linhas'); if (!alvo) return;
  const tipo = TIPOS[visao.tipo], todos = dados[tipo.lista], p = visao.tipo === 'produto';
  $$('[data-fora]').forEach(b => {
    const fora = !!b.dataset.fora;
    b.textContent = `${tipo.abas[+fora]} (${todos.filter(x => !!x.fora === fora).length})`;
    b.setAttribute('aria-selected', fora === visao.fora);
  });
  const termos = simples(visao.q).split(/\s+/).filter(Boolean);
  const itens = todos.filter(x => !!x.fora === visao.fora && (!p || ((!visao.secao || x.c === visao.secao) && termos.every(t => simples(x.n + ' ' + (x.s || '')).includes(t)))));
  alvo.innerHTML = itens.map(x => linha(x, p)).join('') || `<p class="vazio">${
    p && (visao.q || visao.secao) ? 'Nenhum produto encontrado nesta lista.'
    : visao.fora ? `O que você excluir aparece aqui, e dá para trazer de volta.` : 'Nada por aqui ainda.'}</p>`;
}
const linha = (x, p) => `<div class="linha${p ? ' com-foto' : ''}" data-id="${esc(x.id)}">
  ${p ? `<img src="${esc(fotoUrl(x.fotos[0], 1))}" alt="" width="72" height="72" loading="lazy">` : ''}
  <div class="quem"><strong>${esc(p ? x.n : x.nome)}</strong>${p
    ? `<span>${esc([x.s, dados.secoes.find(s => s.id === x.c)?.nome].filter(Boolean).join(' · '))}</span>`
    : `<span>${esc(x.endereco)}, ${esc(x.cidade)}</span><span>WhatsApp ${esc(telefone(x.whatsapp))}</span>`}</div>
  <div class="acoes">${x.fora
    ? '<button type="button" class="link" data-acao="restaurar">Voltar ao site</button><button type="button" class="link perigo" data-acao="apagar">Apagar de vez</button>'
    : '<button type="button" class="link" data-editar>Editar</button><button type="button" class="link perigo" data-acao="excluir">Excluir</button>'}</div></div>`;

let relogio;
function avisar(texto, desfazer) {
  const t = $('#torrada'), b = $('button', t);
  $('span', t).textContent = texto; b.hidden = !desfazer; t.hidden = false;
  b.onclick = () => { t.hidden = true; desfazer(); };
  clearTimeout(relogio); relogio = setTimeout(() => { t.hidden = true; }, desfazer ? 9000 : 5000);
}
async function mudar(acao, tipo, id, botao) {
  const item = dados[TIPOS[tipo].lista].find(x => x.id === id), nome = TIPOS[tipo].nome(item);
  if (acao === 'apagar' && !botao.dataset.certeza) { // dois toques, porque não tem volta
    botao.dataset.certeza = 1; botao.textContent = 'Confirmar: apagar de vez';
    setTimeout(() => { delete botao.dataset.certeza; botao.textContent = 'Apagar de vez'; }, 5000);
    return;
  }
  if (botao) botao.disabled = true;
  try {
    await alterar(acao, tipo, id);
    if (acao === 'excluir') avisar(`${nome} ${TIPOS[tipo].saiu}`, () => mudar('restaurar', tipo, id));
    else avisar(acao === 'restaurar' ? `${nome} ${TIPOS[tipo].voltou}` : `${nome}: apagado.`);
  } catch (e) { avisar(e.message); if (botao) botao.disabled = false; }
}
tela.addEventListener('input', e => {
  if (e.target.id === 'q') { visao.q = e.target.value; desenharLinhas(); }
  if (e.target.id === 'secao') { visao.secao = e.target.value; desenharLinhas(); }
});
tela.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, id = b.closest('[data-id]')?.dataset.id;
  if (d.tipo) { visao.tipo = d.tipo; visao.fora = false; telaPainel(); }
  else if ('fora' in d) { visao.fora = !!d.fora; desenharLinhas(); }
  else if ('novo' in d) FICHAS[visao.tipo].abrir();
  else if ('editar' in d) FICHAS[visao.tipo].abrir(dados[TIPOS[visao.tipo].lista].find(x => x.id === id));
  else if (d.acao) mudar(d.acao, visao.tipo, id, b);
});

/* ---------- fichas ---------- */
// "Medidas:" abre um grupo; as linhas seguintes são os itens dele.
const paraTexto = m => (m || []).map(([t, itens]) => `${t}:\n${itens.join('\n')}`).join('\n\n');
const deTexto = texto => texto.split('\n').map(l => l.trim()).filter(Boolean).reduce((g, l) => {
  if (l.endsWith(':')) g.push([l.slice(0, -1).trim(), []]);
  else { if (!g.length) g.push(['Medidas', []]); g.at(-1)[1].push(l); }
  return g;
}, []).filter(g => g[1].length);

function criarFicha(seletor, tipo, preencher, juntar) {
  const dlg = $(seletor), form = $('form', dlg), erro = $('.erro', dlg), salvar = $('.ficha-pe .botao', dlg), rotulo = salvar.textContent;
  let id, antes, ocupado = false;
  const retrato = () => JSON.stringify([$$('input:not([type=file]),select,textarea', dlg).map(c => c.type === 'checkbox' ? c.checked : c.value), fotos.map(f => f.ref || f.url)]);
  const fechar = () => { if (!ocupado && (retrato() === antes || confirm('Fechar sem salvar as alterações?'))) dlg.close(); };
  $('[data-fechar]', dlg).onclick = fechar;
  dlg.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  form.onsubmit = async e => {
    e.preventDefault();
    if (ocupado) return;
    ocupado = salvar.disabled = true; erro.textContent = ''; salvar.textContent = 'Salvando…';
    try {
      const item = await juntar(t => { salvar.textContent = t; });
      const novo = !id;
      await alterar('salvar', tipo, id, item);
      dlg.close();
      if (novo && visao.fora) { visao.fora = false; desenharLinhas(); }
      avisar(novo ? `${TIPOS[tipo].nome(item)} já está no site.` : 'Alterações salvas.');
    } catch (err) { erro.textContent = err.message; }
    ocupado = salvar.disabled = false; salvar.textContent = rotulo;
  };
  return { abrir(item) { id = item?.id; erro.textContent = ''; fotos = []; preencher(item); antes = retrato(); dlg.showModal(); dlg.scrollTop = 0; } };
}

/* fotos do produto: { ref } já está no servidor; { grande, mini, url } acabou de ser escolhida */
let fotos = [];
async function reduzir(arquivo) {
  const url = URL.createObjectURL(arquivo);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const versao = (lado, q) => {
      const k = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
      return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error()), 'image/jpeg', q));
    };
    const grande = await versao(1200, .84), mini = await versao(460, .8);
    return { grande, mini, url: URL.createObjectURL(mini) };
  } catch { throw new Error(`Não consegui abrir a foto “${arquivo.name}”. Tente outra, em JPG ou PNG.`); }
  finally { URL.revokeObjectURL(url); }
}
function desenharFotos() {
  $('#pFotos').innerHTML = fotos.map((f, i) => `<div><img src="${esc(f.ref ? fotoUrl(f.ref, 1) : f.url)}" alt="Foto ${i + 1}">
    <button type="button" class="tirar" data-tirar="${i}" aria-label="Tirar a foto ${i + 1}">&times;</button>
    <button type="button" class="capa" data-capa="${i}"${i ? '' : ' disabled'}>${i ? 'Usar como capa' : 'Capa'}</button></div>`).join('')
    + (fotos.length < 20 ? '<label class="mais"><span>Adicionar fotos</span><input type="file" id="pArquivos" accept="image/jpeg,image/png,image/webp" multiple></label>' : '');
}
$('#pFotos').addEventListener('click', e => {
  const d = e.target.dataset;
  if (d.tirar) fotos.splice(+d.tirar, 1); else if (d.capa) fotos.unshift(...fotos.splice(+d.capa, 1)); else return;
  desenharFotos();
});
$('#pFotos').addEventListener('change', async e => {
  const arquivos = [...e.target.files], erro = $('#fichaProduto .erro'), rotulo = $('.mais span'), salvar = $('#fichaProduto .botao');
  erro.textContent = ''; salvar.disabled = true;
  for (const [i, a] of arquivos.entries()) {
    if (fotos.length >= 20) { erro.textContent = 'Use no máximo 20 fotos por produto.'; break; }
    rotulo.textContent = `Preparando ${i + 1} de ${arquivos.length}…`;
    try { fotos.push(await reduzir(a)); } catch (err) { erro.textContent = err.message; }
  }
  salvar.disabled = false; desenharFotos();
});

function desenharFiltros(marcados) {
  const s = dados.secoes.find(x => x.id === $('#pSecao').value);
  $('#pFiltros').innerHTML = Object.entries(s.filtros).map(([k, n]) => `<label><input type="checkbox" value="${k}"${marcados.includes(k) ? ' checked' : ''}>${esc(n)}</label>`).join('');
}
const marcados = () => $$('#pFiltros input:checked').map(c => c.value);
$('#pSecao').onchange = () => desenharFiltros(marcados());

const FICHAS = {
  produto: criarFicha('#fichaProduto', 'produto', p => {
    $('#pTitulo').textContent = p ? 'Editar produto' : 'Novo produto';
    $('#pSecao').innerHTML = dados.secoes.map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('');
    $('#pNome').value = p?.n ?? ''; $('#pSub').value = p?.s ?? ''; $('#pFrase').value = p?.d ?? ''; $('#pTexto').value = p?.x ?? '';
    $('#pMedidas').value = paraTexto(p?.m);
    $('#pSecao').value = p?.c ?? (visao.secao || dados.secoes[0].id); $('#pSelo').value = p ? p.b ?? '' : 'Lançamento';
    fotos = (p?.fotos ?? []).map(ref => ({ ref }));
    desenharFiltros(p?.t ?? []); desenharFotos();
  }, async avancar => {
    if (!fotos.length) throw new Error('Escolha pelo menos uma foto.');
    if (!$('#pNome').value.trim()) throw new Error('Preencha o nome do produto.');
    const novas = fotos.filter(f => !f.ref);
    for (const [i, f] of novas.entries()) {
      avancar(`Enviando foto ${i + 1} de ${novas.length}…`);
      f.id ??= crypto.randomUUID();
      for (const [fim, b] of [['-mini', f.mini], ['', f.grande]]) await pedir(`/api/foto?id=${f.id}${fim}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: b });
      f.ref = 'foto:' + f.id; // se o resto falhar, não envia de novo
    }
    avancar('Salvando…');
    return { n: $('#pNome').value, s: $('#pSub').value, c: $('#pSecao').value, t: marcados(), d: $('#pFrase').value, b: $('#pSelo').value, x: $('#pTexto').value, m: deTexto($('#pMedidas').value), fotos: fotos.map(f => f.ref) };
  }),
  loja: criarFicha('#fichaLoja', 'loja', l => {
    $('#lTitulo').textContent = l ? 'Editar loja' : 'Nova loja';
    $('#lNome').value = l?.nome ?? ''; $('#lEndereco').value = l?.endereco ?? ''; $('#lCidade').value = l?.cidade ?? ''; $('#lZap').value = l ? telefone(l.whatsapp) : '';
    mapa();
  }, async () => loja()),
};
const loja = () => ({ nome: $('#lNome').value, endereco: $('#lEndereco').value, cidade: $('#lCidade').value, whatsapp: $('#lZap').value });
function mapa() {
  const l = loja(), a = $('#lMapa');
  a.hidden = !(l.endereco.trim() && l.cidade.trim()); if (!a.hidden) a.href = mapaUrl(l);
}
$('#lEndereco').oninput = $('#lCidade').oninput = mapa;

const falhou = e => { tela.innerHTML = `<p class="vazio">${esc(e.message)}</p>`; };
abrir().catch(falhou);
}
