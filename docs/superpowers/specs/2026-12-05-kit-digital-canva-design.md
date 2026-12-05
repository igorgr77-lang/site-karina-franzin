# Etapa 2: kit digital no Canva (Instagram)

Data: 2026-12-05 · Base: [identidade visual, etapa 1](2026-12-05-identidade-visual-karina-franzin-design.md) (cores, fontes, grafismo e regras valem aqui sem mudança).

## 1. Objetivo
Dar à Karina modelos prontos no **Canva Pro** para postar no Instagram sem sair da marca: abrir o modelo, duplicar a página, trocar texto e foto, baixar.

Fora desta etapa: YouTube (banner e miniatura), capas de destaques e arquivos de gráfica (etapa 3).

## 2. Decisões tomadas com o usuário
| Tema | Decisão |
|---|---|
| Ferramenta | Canva Pro, modelos importados na conta pelo conector do Canva |
| Temas | Dicas e educação · Resultados de alunos · Eventos e treinões · Venda dos planos |
| Formatos | Feed e carrossel (1080×1350) · Story e capa de Reels (1080×1920) |
| Caminho | Modelos gerados por script no repositório e importados no Canva (não usar a IA do Canva) |
| Assinatura | O K aparece **uma vez por peça**: peça com K gigante assina com o nome escrito `KARINA FRANZIN`; peça sem K gigante assina só com o K pequeno |
| Arquivos | Sobem para o GitHub (repositório público) para o Canva importar por link; nenhuma página do site muda |

## 3. Sistema visual por tema
| Tema | Fundo | Grafismo | Assinatura | Destaque |
|---|---|---|---|---|
| Dicas | Preto Carbono `#1a1a1a` | K gigante `#262626` cortado no canto inferior direito + feixe de 2 faixas laranja | nome escrito, branco | etiqueta laranja, título branco |
| Resultados | foto do aluno (cheia) + base preta | feixe de 2 faixas laranja no canto inferior direito, sobre a base preta | K pequeno, branco | tempo da prova em laranja, Barlow 500 |
| Eventos | Laranja K `#ff6b35` | K gigante `#f25a22` + faixa branca | nome escrito, preto | título branco, data e local em preto |
| Venda | Branco `#ffffff` | feixe de faixas preta e laranja no canto superior direito | K pequeno, laranja | laranja só na chamada (botão "Chama no WhatsApp") |

Tipografia (da etapa 1): títulos Barlow Condensed 800 itálico em maiúsculas · etiquetas Barlow Condensed 600 maiúsculas com espaçamento largo · números Barlow Condensed 500 · texto corrido Inter 400/600.

Regras gerais: cor sempre chapada (sem degradê, sombra ou brilho); faixas na inclinação do K (dx/dy 0,9); logo no mesmo lugar em todas as peças do mesmo formato; margem lateral de 90px no feed e 80px nas peças verticais.

## 4. Modelos (5 designs no Canva, 22 páginas)
Pasta no Canva: **Kit Karina Franzin**. Textos de exemplo seguem o tom de voz do `MANUAL_DE_MARCA.md` (acolhedor, ciência, consistência; nada de "sem dor, sem ganho").

### 4.1 Feed (1080×1350), 4 páginas
1. **Resultado de aluno:** foto do aluno, nome + prova, tempo grande ("47:12"), etiqueta "Recorde pessoal".
2. **Depoimento de aluno:** foto menor, frase do aluno entre aspas, nome e há quanto tempo treina. (Tema Resultados.)
3. **Divulgação de treinão/prova:** nome do evento, data, horário, local, "Inscrições abertas". (Tema Eventos.)
4. **Oferta de plano:** nome do plano, 3 benefícios curtos, botão "Chama no WhatsApp". (Tema Venda.)

### 4.2 Carrossel Dicas (1080×1350), 5 páginas
Capa (etiqueta "Dica de treino" + título) · 3 páginas internas numeradas (número grande + título + 2 linhas de texto) · página final ("Salve e mande para quem corre com você").

### 4.3 Carrossel Venda (1080×1350), 5 páginas
Capa · a dor ("Treina sozinho e não evolui?") · a solução (treino com ciência e acompanhamento) · os planos (online e presencial, sem preço fixo no modelo) · chamada para o WhatsApp.

### 4.4 Stories (1080×1920), 4 páginas
Dica rápida · resultado · evento/inscrições · chamada de venda com espaço livre para a figurinha de link.
Área segura: nada importante nos 250px do topo nem nos 340px da base.

### 4.5 Capas de Reels (1080×1920), 4 páginas
Uma por tema. Título e assinatura dentro da faixa central **y 285–1635** (vale para o recorte 4:5 do feed e para o recorte 3:4 do perfil).

### 4.6 Fotos de exemplo
Fotos que já estão no site, só para mostrar como fica (a Karina troca pela foto do dia): `assets/img/karina-hero.jpg`, `assets/img/karina-profile.jpg`, `assets/img/resultados/*`, `assets/img/presencial-iniciante/treino-grupo-votuporanga.webp`, `assets/img/treinao-percurso-lago-assary/card_treinao.webp`.

## 5. Como é feito
1. **Script** em `scripts/kit/` (Node, reaproveitando `scripts/marca/k.js` e a paleta). Cada página é descrita em dados (formato, tema, textos, foto) e vira:
   - uma **camada de arte fixa** (fundo, K gigante, faixas, assinatura) em PNG de alta resolução;
   - **textos editáveis** (fonte e peso indicados acima) e **foto substituível** por cima.
2. **Teste de formato antes de tudo:** gerar a capa do Carrossel Dicas em **PDF** e em **PowerPoint**, importar as duas no Canva e escolher o formato em que a fonte chega certa (Barlow Condensed, itálico 800) e cada texto vira um bloco só. O resto é gerado só nesse formato. Se nenhum dos dois servir, parar e falar com o usuário.
   - **Resultado do teste (05/12/2026): PowerPoint.** As duas versões chegaram com 1080×1350 e a família Barlow Condensed. O PDF juntou etiqueta e título num bloco só e perdeu o itálico. O PowerPoint manteve cada texto no seu bloco, nas posições exatas e com itálico, mas leu o peso como normal e a entrelinha multiplicada por 1,2. Correção no gerador: família só pelo nome (`Barlow Condensed`, `Inter`), negrito para pesos 600 e 800, entrelinha dividida por 1,2. Com negrito o título fica igual ao original.
   - **Importação:** o conector do Canva não transforma arquivo gerado em design editável (a importação por link é só para conteúdo que já era público, e o upload direto vira arquivo solto). O usuário importa os arquivos pela tela do Canva (Upload → Upload files); o resto (conferência, ajustes, logos) é feito pelo conector.
3. **Publicar os arquivos** em `assets/marca/kit/` no GitHub (branch `feat/kit-digital`; vão para a develop no fim) e importar por link do GitHub (`raw.githubusercontent.com`) para a pasta "Kit Karina Franzin", um design por arquivo.
4. **Kit de Marca do Canva Pro:** enviar selo, versão horizontal e K (PNG 1024) como arquivos da conta. Cores (5 da paleta) e fontes (Barlow Condensed para títulos e subtítulos, Inter para texto) pelo conector se ele permitir; senão, passo a passo curto para o usuário.
5. O usuário conecta o Canva nesta sessão só na hora da importação.

## 6. Verificação
- **Teste automático** (`scripts/kit/test-kit.js`): medidas de cada página; só cores da paleta nas artes; textos dentro das margens e das áreas seguras (stories e capas de Reels); um K por peça (K gigante e K pequeno nunca juntos); todas as fotos de exemplo existem.
- **Depois de importar:** exportar cada página do Canva em PNG e comparar com o original (fonte, posição, cor). Corrigir pelo conector o que o Canva tiver mudado.
- `npm test` e `npm run test:marca` continuam passando.

## 7. Entregáveis
- Pasta "Kit Karina Franzin" no Canva com os 5 designs (22 páginas).
- Logos no Canva e Kit de Marca preenchido (ou passo a passo).
- Fontes dos modelos e arquivos gerados no repositório, para refazer quando a marca mudar.
- Seção curta no `MANUAL_DE_MARCA.md` explicando como usar os modelos (duplicar página, trocar foto, regra da assinatura).
