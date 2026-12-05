# Identidade visual Karina Franzin — Etapa 1: base da marca, manual e site

**Data:** 2026-12-05
**Status:** design aprovado em conversa, aguardando revisão desta especificação
**Referência de estilo:** página de apresentação da marca Genia's (BDINE+): narrativa em rolagem, poucas cores, uma fonte de títulos, interações simples (copiar cor, testar fonte).

## 1. Escopo

O projeto completo foi dividido em três etapas. Esta especificação cobre só a **etapa 1**.

| Etapa | Conteúdo | Situação |
|---|---|---|
| **1. Base + manual + site** | logos em vetor, cores, fontes, grafismo, regras de uso, página `/marca/`, aplicação no site | **esta especificação** |
| 2. Kit digital | modelos de post, carrossel, story, capa de Reels, banner e miniatura do YouTube | futura (talvez com Canva) |
| 3. Materiais físicos | arquivos de gráfica (PDF/CMYK) para tenda, wind banner, toalha, camiseta, boné, número de peito, adesivo | futura |

**Restrição:** nada é publicado nesta etapa. Todo o trabalho fica num branch local (`feat/identidade-visual`, criado a partir do `develop`), sem push e sem merge. O usuário testa localmente e decide quando publicar. As alterações não commitadas que já existem em `percursos/` não são tocadas.

## 2. Decisões tomadas

| Tema | Decisão |
|---|---|
| Descritor | **Assessoria de Corrida** (substitui "Treinadora de Corrida" e "Assessoria Esportiva") |
| Fonte de títulos | **Barlow Condensed** (Google Fonts, gratuita) |
| Fonte de texto | **Inter** (já usada no site) |
| Setas (») | **descartadas**, sem uso na marca |
| Grafismo | faixas diagonais no ângulo do K e K gigante tom sobre tom |
| Onde a marca fica | no repositório do site (`assets/marca/` + página `/marca/`) |
| Logo do topo do site | versão horizontal: K \| KARINA FRANZIN / Assessoria de Corrida |
| Página do manual | `/marca/` público, `noindex`, fora do sitemap, sem link no menu, link no painel do admin |
| Tom de voz | **só** no `MANUAL_DE_MARCA.md`, fora da página pública |

## 3. Logos

### 3.1 O K (símbolo)
Redesenho vetorial fiel ao arquivo de 1080px fornecido pelo usuário: as mesmas três peças (traço superior, traço inferior e a ponta/chevron), o corte no traço vertical e o mesmo ângulo. Ajustes permitidos: endireitar as linhas (no original o traço vertical está levemente inclinado), deixar as metades simétricas no eixo horizontal e manter os braços paralelos. Rascunho de geometria (caixa 1080×1080):

```
Traço superior: M294 192 H428 V353.3 L294 502 Z
Traço inferior: M294 888 H428 V726.7 L294 578 Z
Ponta:          M613 192 H788 L475 540 L788 888 H613 L300 540 Z
```

Inclinação das pernas: dx/dy = 0,9 (cerca de 48° em relação à horizontal). Esse ângulo é a base do grafismo.

### 3.2 O selo
A estrutura atual é mantida: círculo dividido ao meio, faixa superior laranja com KARINA FRANZIN em preto, metade inferior preta com **ASSESSORIA DE CORRIDA** em laranja, círculo central preto com anel laranja e o K branco. As letras seguem o estilo atual (geométricas, com o A sem o traço do meio) e são convertidas em curvas, sem depender de fonte instalada. O texto inferior tem 21 caracteres, igual ao antigo, então o arco do texto fica igual.

### 3.3 Versões e cores

| Versão | Uso principal | Variações de cor |
|---|---|---|
| Selo (principal) | perfil de redes sociais, camiseta, adesivo | colorido · preto · branco |
| K solto | ícone do site, boné, toalha, marca-d'água | branco s/ laranja · branco s/ preto · laranja · preto |
| Horizontal | topo do site, assinatura de e-mail, faixa da tenda | para fundo claro · escuro · laranja |
| Vertical | wind banner, story, capa | para fundo claro · escuro · laranja |

Horizontal e vertical: o nome usa Barlow Condensed ExtraBold Itálico, o descritor usa Barlow Condensed SemiBold em maiúsculas espaçadas, e um fio laranja separa o K do texto na horizontal. O texto é convertido em curvas nos arquivos SVG.

### 3.4 Arquivos
- `assets/marca/*.svg`: arquivos originais (fonte da verdade).
- `assets/marca/png/*.png`: gerados por script Node com `sharp` (já instalado) em 512, 1024 e 1080px (perfil).
- Ícones do navegador gerados no mesmo script: 16, 32, 180 (apple-touch), 192 e 512px, mais `favicon.svg`.
- Script de geração versionado em `scripts/` para refazer os PNGs sempre que um SVG mudar.

## 4. Cores

| Nome | HEX | RGB | Papel |
|---|---|---|---|
| Laranja K | `#ff6b35` | 255, 107, 53 | cor da marca, destaques, superfícies de impacto |
| Preto Carbono | `#1a1a1a` | 26, 26, 26 | fundos escuros, textos |
| Branco | `#ffffff` | 255, 255, 255 | fundos claros, K sobre cor |
| Cinza claro (apoio digital) | `#f5f5f5` | 245, 245, 245 | fundos de seção |
| Cinza texto (apoio digital) | `#555555` | 85, 85, 85 | parágrafos secundários |

- O laranja medido no selo atual (`#fc681c`) é unificado em `#ff6b35`.
- O laranja secundário `#f7931e` e os degradês saem da marca. Cor sempre chapada.
- Tom sobre tom do grafismo: laranja escuro `#f25a22` sobre laranja, cinza `#262626` sobre preto.
- CMYK/Pantone ficam para a etapa 3.

## 5. Tipografia

| Uso | Fonte | Peso | Estilo |
|---|---|---|---|
| Títulos de impacto | Barlow Condensed | 800 | itálico, maiúsculas em peças gráficas |
| Descritores, etiquetas | Barlow Condensed | 600 | maiúsculas, espaçamento largo |
| Números (pace, tempo, km) | Barlow Condensed | 500 | normal |
| Texto corrido | Inter | 300–700 | normal |

## 6. Grafismo
- **Faixas diagonais:** feixes de 2 a 3 faixas na inclinação do K (dx/dy 0,9), em laranja, branco ou preto, saindo de um canto ou de uma borda. Usos: cantos de posts, divisores de seção, manga de camiseta, faixa da tenda, vinheta de vídeo.
- **K gigante:** o K em escala grande, cortado pela borda da peça, em tom sobre tom. Uso: fundo de capas, banners e posts de destaque.

## 7. Regras de uso
- **Espaço livre em volta:** igual à largura do traço vertical do K, em todos os lados.
- **Tamanho mínimo:** selo 64px / 2,5cm · horizontal 140px de largura / 3,5cm · K 16px / 0,5cm.
- **Proibido:** distorcer, girar, usar cores fora da paleta, aplicar sombra ou brilho, acrescentar as setas, colocar o selo sobre foto movimentada sem fundo, usar a versão "Treinadora de Corrida" ou ampliar arquivo de baixa resolução.

## 8. Página `/marca/`

**Arquivos:** `marca/index.html`, `marca/assets/marca.css`, `marca/assets/marca.js`. Página independente, sem o menu e o rodapé do site, sem build (HTML estático).
**Visibilidade:** `<meta name="robots" content="noindex, nofollow">`, fora do `sitemap.xml`, sem link no menu do site, com link "Manual da marca" no painel `admin/index.html`.
**Responsiva:** prioridade para celular (vai ser aberta pelo WhatsApp).

| # | Seção | Conteúdo e interação |
|---|---|---|
| 00 | Capa | K montando (as 3 peças entram) com faixas, título "O universo Karina Franzin", faixa em loop: Ciência · Consistência · Evolução · Prevenção · Conquista |
| 01 | A marca | apresentação curta: Karina atleta de elite + fisioterapeuta + educadora física, missão (tirados do manual atual, sem inventar história) |
| 02 | O K | as 3 peças do K e o ângulo de 48°; ao passar o mouse ou tocar, as peças se afastam |
| 03 | Versões | cada versão sobre fundo claro, escuro e laranja, com botões para baixar SVG e PNG |
| 04 | Regras de uso | espaço livre, tamanhos mínimos, exemplos proibidos riscados |
| 05 | Cores | amostras, clique para copiar HEX ou RGB, com aviso "copiado" |
| 06 | Tipografia | amostras da Barlow Condensed e da Inter, campo "teste a fonte" |
| 07 | Grafismo | faixas diagonais e K gigante, com exemplos |
| 08 | Aplicações | prévias em vetor, marcadas como "prévia": topo do site, post, story, banner do YouTube, camiseta, tenda, wind banner |
| 09 | Downloads | lista de todos os arquivos de `assets/marca/` com link direto |

Acessibilidade: textos alternativos nos logos, contraste AA nos textos e `prefers-reduced-motion` desliga as animações.

## 9. Aplicação no site

1. **Logo do topo:** em `components/navbar.html` (que os templates usam no build) e nas 55 páginas geradas que já têm o menu escrito, o par `<img class="navbar-logo" src="/assets/img/KarinaFranzin80.webp">` + `<span class="navbar-name">` é trocado pela versão horizontal branca em SVG (`<img>` com largura e altura explícitas, alt "Karina Franzin — Assessoria de Corrida"). Versão compacta no celular. A troca é feita por script, com verificação de quantas páginas mudaram.
2. **Fonte:** Barlow Condensed (500, 600, 700, 800 e 800 itálico; 700 e 800 normais evitam negrito falso nos títulos que já usam peso 800) entra no link do Google Fonts já existente, nas páginas e nos templates, mantendo o carregamento assíncrono atual. Nova variável `--font-display`, aplicada a h1, h2 e aos números de destaque. Sem maiúsculas forçadas em títulos longos (blog).
3. **Ícones:** `favicon.png` (512×512), `apple-touch-icon.png` (180×180) e `favicon.svg` (novo, com `<link rel="icon" type="image/svg+xml">` inserido antes dos ícones atuais) passam a ser o K branco sobre laranja. No `site.webmanifest`, o nome muda para "Karina Franzin - Assessoria de Corrida".
   - **Exceção:** `percursos/index.html`, `percursos/corrida-de-rua-de-moncoes/index.html` e `percursos/corrida-no-lago-assary-votuporanga/index.html` têm alterações do usuário ainda não commitadas e ficam de fora. O script de aplicação pode rodar de novo sem duplicar nada, para incluí-las depois que o usuário commitar.
4. **Arquivos antigos do logo:** `assets/img/KarinaFranzin80.webp`, `assets/img/logo.jpg` e `assets/img/logoKarinaFranzin.png` são regerados a partir do selo novo, com os mesmos nomes e dimensões. As páginas que usam esses arquivos ganham o selo novo sem edição.
5. **Variáveis de CSS:** `css/styles.css` ganha `--kf-laranja`, `--kf-preto`, `--kf-branco` e `--font-display`. As variáveis atuais continuam, para nada quebrar.
6. **`MANUAL_DE_MARCA.md`:** atualizado com descritor, versões de logo, paleta sem `#f7931e`, Barlow Condensed + Inter, grafismo, regras de uso e link para `/marca/`. O tom de voz e o prompt para IAs continuam só nesse arquivo.

**Fora desta etapa:** imagem de compartilhamento (OG), schema.org, layout das seções e redesenho de páginas.

## 10. Testes (locais, antes de qualquer publicação)
- Servidor local com a configuração `site-karina` (`python -m http.server 8090`).
- Páginas verificadas, no computador (1280px) e no celular (375px): página inicial, uma página de percurso, um artigo do blog, uma página de evento que usa `logo.jpg`, `plano-performance/` e `/marca/`.
- Itens conferidos: logo do topo (nítido, sem quebra de layout, nas duas cores de navbar), títulos em Barlow, ícone na aba, console sem erros, downloads de `/marca/` funcionando, copiar cor funcionando, `noindex` presente.
- Contagem por script: nenhuma página com `KarinaFranzin80.webp` no menu e todas com Barlow no link de fontes.
- Ao final, o servidor fica rodando para o usuário testar. Nenhum push e nenhum merge.

## 11. Riscos
- **Letras do selo:** reproduzir o estilo atual das letras em curvas é a parte mais manual. Se a primeira versão não ficar fiel, mostro para o usuário antes de aplicar no site.
- **Conversão de texto em curvas:** depende de uma biblioteca para ler a fonte (fontTools no Python ou opentype.js no Node). Se precisar instalar, isso é dito antes.
- **Edição em massa de HTML:** o script mostra a lista de arquivos alterados e o diff é revisado antes do commit local.
