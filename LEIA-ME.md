# Castro Móveis: site e área da loja

- Site: https://castro-moveis.vercel.app
- Área da loja: https://castro-moveis.vercel.app/gerenciar

## Pastas

| Pasta | O que tem |
|---|---|
| `public/` | O site (`index.html`), a área da loja (`gerenciar.html` e `gerenciar.js`) e as fotos do catálogo inicial |
| `api/` | O servidor: entrada com senha, catálogo, alterações e fotos enviadas |
| `lib/` | Regras usadas pelo servidor: sessão, armazenamento e validação |
| `dados/` | Seções do site e o catálogo e as lojas iniciais |

## Onde ficam os produtos e as lojas

Na área da loja. Os arquivos `dados/produtos.json` e `dados/lojas.json` são só o ponto de partida: depois da primeira alteração feita na área da loja, vale o que está no armazenamento da Vercel (Blob `castro-moveis-dados`), e editar esses dois arquivos não muda mais o site. As seções e os filtros continuam em `dados/secoes.json`.

## Senha

Fica na variável `SENHA_ADMIN` do projeto na Vercel (Settings > Environment Variables, ambiente Production), com 8 caracteres ou mais. Depois de criar ou trocar, é preciso publicar de novo (Deployments > Redeploy). Trocar a senha desconecta todo mundo. Nunca escreva a senha neste repositório, que é público.

## Publicação

Cada envio para a `main` publica o site. Cópias de teste (preview) usam dados separados e não mexem nos de verdade.
