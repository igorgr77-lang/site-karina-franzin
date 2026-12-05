# Etapa 3 (parte 1): tenda 3×3 e wind banner para a gráfica

Data: 2026-12-05 · Base: [identidade visual, etapa 1](2026-12-05-identidade-visual-karina-franzin-design.md) e [kit digital, etapa 2](2026-12-05-kit-digital-canva-design.md). Cores, fontes, grafismo e a regra "um K por peça" valem aqui sem mudança.

## 1. Objetivo
Gerar arquivos prontos para a gráfica imprimir a **tenda sanfonada 3×3 m** e o **wind banner pena (~3 m)** da Karina Franzin, que serão usados em provas e treinões.

Fica para depois (outras partes da etapa 3): toalha, camiseta, boné, número de peito, adesivo.

## 2. Decisões tomadas com o usuário
| Tema | Decisão |
|---|---|
| Prioridade | tenda e wind banner |
| Tenda | sanfonada 3×3 m; imprime o **teto completo** (4 águas + 4 testeiras) e a **parede de fundo** |
| Wind banner | **pena (feather)**, cerca de 3 m de altura, uma face |
| Conteúdo | **só a marca**: sem Instagram, site, WhatsApp nem QR code |
| Cor | **opção A, laranja**: teto laranja, testeiras e parede de fundo pretas, wind banner laranja |
| Como fazer | script no repositório gera PDF vetorial em CMYK (mesmo caminho do kit digital) |
| Medidas | padrão de mercado até chegar o gabarito da gráfica; ficam num arquivo de configuração só |

## 3. Peças
| Peça | Medida final | Quantidade | Arte |
|---|---|---|---|
| Água do teto | triângulo, base 3,00 m × altura inclinada 1,80 m | 4 iguais | laranja liso + feixe de 2 faixas brancas no canto inferior direito, na inclinação do K |
| Testeira | 3,00 × 0,25 m | 4 iguais | preto, `KARINA FRANZIN` branco centralizado, altura de letra 12 cm |
| Parede de fundo | 3,00 × 2,00 m | 1 | preto; K gigante tom sobre tom cortado à direita; à esquerda `KARINA FRANZIN` branco e `ASSESSORIA DE CORRIDA` laranja |
| Wind banner pena | vela 0,70 × 2,50 m (formato de pena: topo curvo, lado do mastro reto) | 1 | laranja; K branco no alto; `KARINA FRANZIN` branco descendo na vertical (lido de baixo para cima) |

**Um K por peça:** na parede de fundo o K é o gigante, então a assinatura é o nome escrito (sem o K pequeno do esboço). Água do teto e testeira não têm K. No wind banner o K é o pequeno do alto, e o nome vem separado dele.

## 4. Regras de impressão
- **Sangria:** 3 cm em volta de cada peça. O fundo e o grafismo vão até a sangria.
- **Área segura:** nenhum texto ou logo a menos de 10 cm da linha de corte (costura, bainha, ilhós). No wind banner, 10 cm extras no lado do mastro, onde fica o túnel de tecido. Na testeira (só 25 cm de altura) a margem é de 4 cm em cima (costura no teto) e embaixo (bainha), e 10 cm nas laterais.
- **Marcas de corte** nos cantos, fora da sangria. A água do teto, por ser triangular, tem também o contorno do corte em linha fina, numa camada separada que não é impressa.
- **Escala 1:1**, vetorial, letras convertidas em curvas. Fotos não são usadas.

## 5. Cores de impressão
| Cor | Tela | CMYK | Referência |
|---|---|---|---|
| Laranja K | `#ff6b35` | C0 M72 Y85 K0 | Pantone 1645 C |
| Preto Carbono (áreas grandes) | `#1a1a1a` | C60 M40 Y40 K100 (preto rico) | |
| K gigante tom sobre tom | `#262626` | C0 M0 Y0 K80 | mais claro que o fundo, para aparecer no tecido |
| Branco | `#ffffff` | sem tinta | cor do tecido |

O arquivo só usa essas quatro cores. Recomendação para o usuário: pedir uma **prova de cor** no mesmo tecido antes da tiragem.

## 6. Entregáveis
Em `assets/marca/grafica/`:
- `tenda-teto.pdf`: uma água (imprimir 4×).
- `tenda-testeira.pdf`: uma testeira (imprimir 4×).
- `tenda-parede-fundo.pdf`
- `wind-banner-pena.pdf`
- `LEIA-ME-GRAFICA.pdf`: uma página A4 com cada peça, medida final, medida com sangria, quantidade, cores (CMYK e Pantone) e a observação de que a impressão do wind banner é de uma face.
- `previa.png`: a tenda montada vista de frente e o wind banner ao lado, para o usuário conferir.

## 7. Como é feito
- **Script** em `scripts/grafica/` (Node, CommonJS), reaproveitando `scripts/marca/k.js` (K) e `scripts/marca/wordmark-paths.json` (letras de `nome` e `descritor`), e `pdfkit`, que já está no projeto (aceita cor CMYK).
- `config.js`: medidas, sangria, área segura e cores CMYK. **Trocar o gabarito = mudar só este arquivo.**
- Cada peça é descrita em dados (formato, fundo, elementos com posição em cm) e um exportador único desenha o PDF a partir deles. A prévia é feita com `sharp`, a partir do mesmo desenho, convertido em SVG.
- Comando: `npm run grafica`.

## 8. Verificação
Teste automático (`scripts/grafica/test-grafica.js`, `npm run test:grafica`):
- tamanho de cada página = medida final + 2 × sangria + margem das marcas de corte;
- só as quatro cores da tabela;
- todo texto e logo dentro da área segura (e fora da faixa do mastro no wind banner);
- um K por peça (nenhuma peça com dois);
- os seis arquivos existem.

`npm test`, `npm run test:marca` e `npm run test:kit` continuam passando. O usuário confere a `previa.png` e os PDFs antes de mandar para a gráfica.

## 9. Publicação
Trabalho no branch `feat/grafica` (a partir da develop). Os arquivos vão para o repositório. Nenhuma página do site muda. Merge na develop e na main só com o OK do usuário.
