# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primário: quem quer começar a correr do zero, em qualquer lugar do Brasil.** Chega pelo Instagram (@karina_franzin), pelo Google (artigos do blog, páginas de corrida por cidade) ou por indicação, quase sempre no celular e muitas vezes dentro do navegador embutido do Instagram. Tem medo de se machucar, de não dar conta e de "não ser corredor". O trabalho dele no site: entender se a assessoria serve para alguém como ele, confiar na treinadora e assinar um plano.

**Secundário: quem já corre** e quer bater recorde pessoal (RP) ou se preparar para uma prova de 5 km, 10 km, 21 km ou 42 km. Procura credencial técnica e plano certo para o objetivo.

**Local: corredores de Votuporanga e região**, para o plano Presencial Iniciante, os treinões e o guia de onde correr. Complementa o online e não guia o layout das páginas principais.

**Alunos ativos** usam o Portal do Atleta e a área do atleta (tela de app, modo Operate).

## Product Purpose

Assessoria de corrida da Karina Franzin, **online para o Brasil todo** e presencial em Votuporanga-SP. O site existe para transformar visitante em aluno. **A conversão principal é a assinatura de um plano em `/planos`** (checkout com cartão ou Pix). O WhatsApp fica como apoio para tirar dúvidas antes de assinar.

O site também sustenta a marca: blog (SEO e GEO), eventos e treinões, estratégia de prova por percurso, cupons de parceiros, história da Karina e portfólio.

Sucesso: mais assinaturas em `/planos`, vindas principalmente de iniciantes, e menos dúvidas básicas chegando ao WhatsApp.

## Positioning

Uma treinadora que é **atleta de elite em atividade e fisioterapeuta ao mesmo tempo**. Ela foi campeã do pelotão geral da São Silvestre (2023), campeã da Meia Maratona de Brasília Elite (2022) e 5ª melhor brasileira na SP City Marathon (2025), e prescreve treino com olhar de prevenção de lesão e biomecânica. Para o iniciante, isso quer dizer começar com segurança, acompanhado por alguém que sabe do alto rendimento e cuida do corpo.

## Operating Context

- Treino prescrito pelo app **Treinus**. Acompanhamento individual pelo WhatsApp.
- Planos online Bronze, Prata e Ouro em `/planos`. O preço e o que cada plano inclui estão sempre em `planos/index.template.html`, e nenhum valor deve ser repetido de memória.
- **Plano Performance**: treino + nutrição em parceria com o nutricionista Renan Rodrigues (`/plano-performance/`).
- **Presencial Iniciante** em Votuporanga: treino presencial às segundas às 18h30 + 2 treinos online por semana. Tem Lista VIP de pré-venda.
- Eventos e treinões com parceiros locais (Lord Lion Cervejaria e outros).
- Grande parte das visitas vem do navegador embutido do Instagram no celular.

## Capabilities and Constraints

- Site estático em HTML, CSS e JS. As páginas saem de arquivos `*.template.html` compilados por `node build-blog.js`. **Nunca editar o `.html` gerado**, só o template (ou `components/navbar.html` e `components/footer.html`).
- Hospedagem no GitHub Pages atrás de um Cloudflare Worker com **CSP bloqueante**. A home usa CSP rígida, sem script inline nem `onclick`. Fonte, script ou iframe externo novo exige incluir o domínio no Worker antes.
- Blog e artigos vêm do Supabase via build. Checkout e backend ficam em serviços próprios (Efí, Render, Vercel).
- `/admin` (CMS) e o Portal do Atleta são telas de operação, não de venda.
- Branch de trabalho: `develop`. Publicação pela `main`.

## Brand Commitments

Fonte de verdade: `MANUAL_DE_MARCA.md` e a pasta `marca/`.

- Nome: **Karina Franzin · Assessoria de Corrida**. Não usar "Treinadora de Corrida" nem "Assessoria Esportiva" nos logos.
- Voz: acolhedora e encorajadora ("qualquer pessoa pode correr"), apoiada em ciência e fisioterapia (treino inteligente, prevenção, biomecânica).
- Proibido: clichês de sofrimento ("no pain, no gain"), promessas milagrosas, emagrecimento rápido.
- Fotos: corredores reais, com suor, esforço e conquista. Nada de estúdio ou modelo posado.
- Regras visuais vinculantes do manual: laranja `#ff6b35`, preto carbono `#1a1a1a` e branco, sempre chapados e **sem degradê**. **Nunca usar azul ou roxo.** Barlow Condensed nos títulos e Inter no texto corrido. Sem setas nas peças da marca. Os detalhes do sistema visual ficam no DESIGN.md.

## Evidence on Hand

- Conquistas e tempos reais da Karina (5 km 17:50 · 10 km 36:42 · 21 km 1:20:45), registrados em `PROJETO-SITE-KARINA-CONTEXTO-IA.md`.
- Prints de depoimentos de alunos no WhatsApp: `assets/img/feedbacks/` (10 imagens).
- Fotos de resultados e pódios de alunos: `assets/img/resultados/`, `assets/img/alunos-podio-0*.jpg`.
- Fotos da Karina: `assets/img/karina-hero.jpg`, `assets/img/karina-profile.jpg`. Coberturas de provas em `portifolio/`.
- Logos de parceiros: `assets/img/parceiros/`.
- **Não inventar** depoimentos, números de alunos, taxas de sucesso, preços ou parceiros. Sempre usar o que já existe nesses arquivos.

## Product Principles

1. **O iniciante primeiro.** Cada página principal precisa responder rápido à pergunta "isso serve para mim, que nunca corri?", antes de falar com quem já corre.
2. **O caminho termina em `/planos`.** A página leva até a assinatura. O WhatsApp tira dúvidas e não compete com o checkout.
3. **Credencial dá confiança, não intimida.** O título de elite e a fisioterapia aparecem como garantia de segurança, não como distância entre a Karina e o aluno.
4. **Prova real acima de discurso.** Fotos, resultados e conversas de alunos de verdade valem mais que adjetivos.
5. **Celular e Instagram são o ambiente padrão.** Tudo precisa funcionar bem numa tela estreita, dentro do navegador do Instagram.

## Accessibility & Inclusion

Público amplo e de todas as idades, muitos com pouca familiaridade com tecnologia. Contraste legível sobre o laranja e o preto, alvos de toque confortáveis e texto claro sem jargão técnico de treino sem explicação.
