---
name: Karina Franzin · Assessoria de Corrida
description: Pessoas reais correndo juntas, em laranja chapado e títulos condensados em itálico.
colors:
  laranja-k: "#ff6b35"
  laranja-k-fundo: "#e55a25"
  laranja-tom-sobre-tom: "#f25a22"
  preto-carbono: "#1a1a1a"
  preto-tom-sobre-tom: "#262626"
  branco: "#ffffff"
  cinza-secao: "#f5f5f5"
  cinza-linha: "#e0e0e0"
  cinza-texto: "#555555"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "0.3px"
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "0.3px"
  title:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
  label:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.12em"
  numeral:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "2rem"
    fontWeight: 500
    lineHeight: 1
    fontFeature: "\"tnum\" 1"
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  body-lead:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  none: "0px"
  sm: "4px"
  md: "8px"
  full: "999px"
spacing:
  xs: "8px"
  sm: "16px"
  md: "24px"
  lg: "48px"
  xl: "80px"
  gutter: "20px"
components:
  button-primary:
    backgroundColor: "{colors.laranja-k}"
    textColor: "{colors.preto-carbono}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "16px 32px"
  button-primary-hover:
    backgroundColor: "{colors.laranja-k-fundo}"
    textColor: "{colors.preto-carbono}"
  button-on-dark:
    backgroundColor: "{colors.branco}"
    textColor: "{colors.preto-carbono}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "16px 32px"
  button-outline-light:
    backgroundColor: "transparent"
    textColor: "{colors.branco}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "14px 30px"
  card:
    backgroundColor: "{colors.branco}"
    textColor: "{colors.preto-carbono}"
    rounded: "{rounded.md}"
    padding: "32px"
  card-dark:
    backgroundColor: "{colors.preto-carbono}"
    textColor: "{colors.branco}"
    rounded: "{rounded.md}"
    padding: "32px"
  navbar:
    backgroundColor: "{colors.preto-carbono}"
    textColor: "{colors.branco}"
    height: "72px"
  tag:
    backgroundColor: "{colors.laranja-k}"
    textColor: "{colors.preto-carbono}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "4px 10px"
---

# Design System: Karina Franzin · Assessoria de Corrida

## Overview

**Creative North Star: "Pelotão da Karina"**

O site é um pelotão: gente de verdade correndo junto, com a Karina na frente puxando o ritmo. As fotos de alunos e da própria Karina, suados, cansados e sorrindo na chegada, são a principal superfície do site. A marca envolve as fotos: laranja chapado, preto carbono e branco, títulos em Barlow Condensed ExtraBold Itálico em maiúsculas, que lembram número de peito e faixa de chegada. O resto da interface fica em segundo plano para as pessoas aparecerem.

O sistema é **chapado**. A cor e o contraste fazem o trabalho que sombra, brilho e degradê fariam. Cantos quase retos, blocos de cor inteiros, tipografia condensada e grande. A energia vem do tamanho do título, do laranja ocupando um bloco inteiro e do K gigante cortado pela borda, nunca de efeito.

O ambiente padrão é o celular, quase sempre dentro do navegador do Instagram. Tudo é pensado primeiro numa coluna estreita.

**Key Characteristics:**
- Fotos reais de corredores como superfície principal, nunca banco de imagem nem estúdio.
- Três cores chapadas (laranja, preto, branco) mais dois cinzas de apoio. Sem azul, roxo ou dourado.
- Títulos em Barlow Condensed ExtraBold Itálico em maiúsculas, e texto corrido em Inter.
- Números de corrida (pace, tempo, distância) em Barlow Condensed Medium, tabulares.
- Superfícies chapadas: quase sem sombra, cantos de 4–8px.

## Colors

Uma paleta de prova: um laranja que grita, um preto que segura e o branco que respira.

### Primary
- **Laranja K** (`laranja-k`): a cor da marca. Botões de assinatura, destaques, tags e blocos de impacto de seção inteira. Todo texto sobre laranja é preto carbono (ver a regra abaixo).
- **Laranja Fundo** (`laranja-k-fundo`): só para o hover e o estado pressionado do botão laranja.
- **Laranja Tom sobre Tom** (`laranja-tom-sobre-tom`): exclusivo do K gigante decorativo sobre fundo laranja.

### Neutral
- **Preto Carbono** (`preto-carbono`): fundo escuro de seções, navbar, rodapé e cor de todo texto principal sobre claro.
- **Preto Tom sobre Tom** (`preto-tom-sobre-tom`): exclusivo do K gigante sobre fundo preto e do fundo de cards sobre preto.
- **Branco** (`branco`): fundo claro principal e texto sobre laranja e preto.
- **Cinza Seção** (`cinza-secao`): fundo de seções alternadas no claro.
- **Cinza Linha** (`cinza-linha`): bordas de campos e divisórias de 1px.
- **Cinza Texto** (`cinza-texto`): parágrafos secundários sobre branco ou cinza seção. Nunca sobre laranja nem sobre preto.

### Named Rules
**The Chapado Rule.** Cor é sempre sólida. Nada de degradê, nem preto-para-cinza, nem véu laranja sobre foto. Para escurecer uma foto e dar leitura ao texto, use uma camada preta sólida com opacidade.

**The Texto Preto no Laranja Rule.** Branco sobre o Laranja K tem contraste de 2,8:1 e não passa nem para texto grande. Sobre laranja, texto e botão de texto são sempre Preto Carbono (6,4:1). O K branco do logo é desenho, não texto, e continua branco. Laranja como cor de texto só sobre preto; sobre branco, use o laranja escuro `#a8360d` da escala tonal.

**The Três Cores Rule.** Laranja, preto e branco são a marca, e os cinzas só apoiam. Azul e roxo são proibidos pelo manual. O dourado e o âmbar (`#ffb703`, `#ff8f00`) e o preto `#0a0a0a` das páginas em Tailwind são desvio a migrar para Laranja K e Preto Carbono.

## Typography

**Display Font:** Barlow Condensed (com Arial Narrow)
**Body Font:** Inter (com a fonte do sistema)

**Character:** Barlow Condensed em itálico tem cara de número de peito e de placar de chegada: estreita, pesada, inclinada para a frente. Inter é neutra e legível em tela pequena e deixa o título falar.

### Hierarchy
- **Display** (800 itálico, maiúsculas, `3.5rem` no desktop e cerca de `2.5rem` no celular, linha 1.05): o título principal da página, um por página.
- **Headline** (800 itálico, maiúsculas, `2.5rem`, linha 1.1): título de seção.
- **Title** (700, `1.5rem`): título de card, de plano, de passo.
- **Label** (600, maiúsculas, `0.875rem`, espaçamento 0.12em): etiquetas, descritores, texto de botão e tags.
- **Numeral** (500, tabular): pace, tempo, distância, preço. Número de corrida é sempre Barlow e nunca Inter.
- **Body** (Inter 400, `1rem`, linha 1.6, até 68ch): texto corrido.
- **Body Lead** (Inter 400, `1.15rem`): o subtítulo logo abaixo do título principal.

### Named Rules
**The Uma Família de Título Rule.** Todo título, botão e etiqueta usa Barlow Condensed. Oswald e Montserrat (hoje no `/planos` e em mais 25 páginas em Tailwind) são desvio e devem ser trocados por Barlow ao mexer nessas páginas.

**The Inter Fica Rule.** Inter é escolha do manual de marca, não um padrão genérico. Não troque por outra fonte de texto.

## Layout

Container de no máximo `1200px` com respiro lateral de `20px`. Seções em blocos de cor inteiros, alternando branco, cinza seção, preto e, com moderação, laranja, com espaçamento vertical generoso (`80px` no desktop e cerca de `48px` no celular). Pontos de quebra observados: `968px`, `768px`, `480px` e `360px`. O celular vem primeiro: no navegador do Instagram, o primeiro bloco precisa mostrar quem é a Karina, para quem é a assessoria e o caminho até os planos sem rolar demais.

**The Uma Coluna Primeiro Rule.** Todo layout nasce numa coluna de 360px e só depois ganha colunas.

## Elevation & Depth

Sistema chapado. A profundidade vem do contraste entre blocos de cor (branco sobre cinza, card preto tom sobre tom sobre preto) e de fotos sangradas, não de sombra. O código atual ainda tem sombras suaves em cards e uma sombra laranja no botão principal. A direção é retirar essas sombras quando a página for revisada.

### Named Rules
**The Sem Brilho Rule.** Nenhuma sombra colorida, brilho ou glow (o manual proíbe sombra e brilho na marca). Uma sombra neutra discreta só se justifica em elemento que flutua de verdade sobre o conteúdo: menu aberto, modal, botão flutuante do WhatsApp.

## Shapes

Cantos quase retos: `4px` em botões, tags e campos, e `8px` em cards e imagens. Círculo só para avatar e botão flutuante. Os cards de `12–14px` e os botões em pílula das páginas em Tailwind são desvio. A forma de assinatura é o **K gigante cortado pela borda**, em tom sobre tom, como fundo de bloco de impacto.

## Components

### Buttons
- **Shape:** canto de 4px.
- **Primary:** laranja K com texto preto carbono em Barlow 600 maiúsculo espaçado, `16px 32px`. Um por bloco, e leva ao `/planos`.
- **Hover / Focus:** fundo passa para Laranja Fundo, sem pular nem ganhar sombra. Contorno de foco visível de 2px em branco ou preto, conforme o fundo.
- **Escuro:** botão preto carbono com texto branco, para a ação principal sobre o bloco laranja.
- **On dark:** botão branco com texto preto sobre foto.
- **Outline light:** borda de 2px branca e texto branco, para a ação secundária sobre escuro.

### Cards / Containers
- **Corner Style:** 8px.
- **Background:** branco sobre cinza seção, ou preto tom sobre tom sobre preto.
- **Shadow Strategy:** nenhuma, ver Elevation & Depth.
- **Border:** no máximo 1px Cinza Linha. Nunca faixa colorida lateral.
- **Internal Padding:** 32px no desktop e 24px no celular.

### Inputs / Fields
- **Style:** fundo branco, borda 1px Cinza Linha, canto 4px.
- **Focus:** borda passa para laranja K com contorno visível.

### Navigation
Navbar fixa. Transparente sobre a foto da home e preto carbono sólido nas demais páginas e ao rolar. Logo à esquerda, links em Inter e um botão laranja de ação. No celular, um menu em tela cheia preto. Precisa funcionar dentro do navegador do Instagram.

### Prova Real (signature)
Carrossel de prints de conversa no WhatsApp e grade de fotos de pódio e de chegada de alunos. É o coração do Pelotão: foto grande, legenda curta com nome e prova, sem moldura enfeitada.

## Do's and Don'ts

### Do:
- **Do** colocar uma foto real de corredor (aluno ou Karina) no primeiro bloco de toda página de venda.
- **Do** escrever títulos em Barlow Condensed 800 itálico maiúsculo, e números de corrida em Barlow 500 tabular.
- **Do** usar blocos inteiros de laranja chapado para os momentos de impacto, com o K gigante tom sobre tom ao fundo.
- **Do** manter um único botão laranja por bloco, apontando para `/planos`.
- **Do** testar cada página a 360px de largura antes de dar por pronta.

### Don't:
- **Don't** usar degradê de nenhum tipo (Chapado Rule).
- **Don't** usar azul, roxo, dourado ou âmbar.
- **Don't** usar Oswald, Montserrat ou qualquer fonte de título que não seja Barlow Condensed.
- **Don't** aplicar sombra colorida, glow ou brilho em botões, logo ou cards.
- **Don't** usar faixa colorida na lateral de cards e depoimentos (como o `border-left` laranja atual do card de depoimento).
- **Don't** usar setas decorativas nas peças da marca.
- **Don't** usar foto de banco de imagem, de estúdio ou de modelo posado.
- **Don't** pôr texto corrido cinza sobre laranja ou sobre preto.
