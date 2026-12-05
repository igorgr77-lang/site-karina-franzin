// Os 5 designs do kit (22 páginas). Textos de exemplo no tom de voz da marca.
// Fotos: imagens do próprio site, só para mostrar como fica.
const FOTO = {
  resultado: 'assets/img/resultados/aluna-primeiro-lugar-corrida-karina-franzin-2.webp',
  depoimento: 'assets/img/resultados/aluna-assessoria-corrida-karina-franzin-1.webp',
  storyResultado: 'assets/img/resultados/aluna-podio-geral-assessoria-corrida-karina-franzin-2.webp',
  reelsResultado: 'assets/img/resultados/alunos-assessoria-corrida-karina-franzin-1.webp',
};

module.exports = [
  {
    id: 'feed', titulo: 'Feed', format: 'feed', pages: [
      { id: 'resultado', layout: 'resultado', theme: 'resultados', photo: FOTO.resultado, c: { etiqueta: 'Recorde pessoal', nome: 'Nome do aluno · 10K de Novo Horizonte', tempo: '47:12' } },
      { id: 'depoimento', layout: 'depoimento', theme: 'resultados', photo: FOTO.depoimento, c: { frase: '“Nunca pensei que fosse correr 10K. Hoje eu corro sem dor e com prazer.”', nome: 'Nome do aluno', detalhe: 'Aluno há 2 anos' } },
      { id: 'evento', layout: 'evento', theme: 'eventos', c: { etiqueta: 'Treinão · inscrições abertas', titulo: 'Treinão do Lago', data: 'SÁB 14/12 · 6H', local: 'Lago Assary, Votuporanga' } },
      { id: 'oferta', layout: 'oferta', theme: 'venda', c: { etiqueta: 'Assessoria online', titulo: 'Seu primeiro 10K com plano', texto: 'Treino feito para a sua rotina\nAcompanhamento de perto\nCiência e prevenção de lesões', cta: 'Chama no WhatsApp' } },
    ],
  },
  {
    id: 'carrossel-dicas', titulo: 'Carrossel Dicas', format: 'feed', pages: [
      { id: 'capa', layout: 'capa', theme: 'dicas', c: { etiqueta: 'Dica de treino', titulo: '3 erros que travam o seu pace', texto: 'E o que fazer no lugar de cada um.', dica: 'Arrasta para o lado' } },
      { id: 'dica-1', layout: 'interna', theme: 'dicas', c: { numero: '01', titulo: 'Correr forte todo dia', texto: 'O corpo evolui no descanso. Intercale treinos fortes com rodagens leves.' } },
      { id: 'dica-2', layout: 'interna', theme: 'dicas', c: { numero: '02', titulo: 'Pular o fortalecimento', texto: 'Músculo forte protege joelho e quadril. Duas sessões por semana já fazem diferença.' } },
      { id: 'dica-3', layout: 'interna', theme: 'dicas', c: { numero: '03', titulo: 'Copiar o treino dos outros', texto: 'Cada corpo tem um ritmo. Treino bom é o que respeita a sua rotina e o seu histórico.' } },
      { id: 'final', layout: 'final', theme: 'dicas', c: { titulo: 'Salve e mande para quem corre com você', texto: 'Um passo de cada vez. Bora treinar?' } },
    ],
  },
  {
    id: 'carrossel-venda', titulo: 'Carrossel Venda', format: 'feed', pages: [
      { id: 'capa', layout: 'capa', theme: 'venda', c: { etiqueta: 'Assessoria de Corrida', titulo: 'Treina sozinho e não evolui?', dica: 'Arrasta para o lado' } },
      { id: 'dor', layout: 'texto', theme: 'venda', c: { etiqueta: 'O problema', titulo: 'Planilha pronta não conhece você', texto: 'Sem ajuste, o treino vira cansaço, dor e vontade de desistir.' } },
      { id: 'solucao', layout: 'texto', theme: 'venda', c: { etiqueta: 'A solução', titulo: 'Treino inteligente, feito para você', texto: 'Ciência do treinamento e fisioterapia para evoluir com saúde e sem lesão.' } },
      { id: 'planos', layout: 'planos', theme: 'venda', c: { etiqueta: 'Os planos', titulo: 'Online ou presencial', bloco1: 'Online', texto1: 'Para correr de qualquer lugar, com planilha ajustada toda semana.', bloco2: 'Presencial', texto2: 'Treinos em grupo em Votuporanga, com a Karina ao seu lado.' } },
      { id: 'cta', layout: 'cta', theme: 'venda', c: { titulo: 'Bora começar?', texto: 'Me chama e a gente monta o seu plano.', cta: 'Chama no WhatsApp' } },
    ],
  },
  {
    id: 'stories', titulo: 'Stories', format: 'vertical', pages: [
      { id: 'dica', layout: 'capa', theme: 'dicas', c: { etiqueta: 'Dica rápida', titulo: 'Rodagem leve é treino, sim', texto: 'Se dá para conversar, o ritmo está certo.' } },
      { id: 'resultado', layout: 'resultado', theme: 'resultados', photo: FOTO.storyResultado, c: { etiqueta: 'Pódio', nome: 'Nome do aluno · 5K de Votuporanga', tempo: '22:40' } },
      { id: 'evento', layout: 'evento', theme: 'eventos', c: { etiqueta: 'Faltam 3 dias', titulo: 'Treinão do Lago', data: 'SÁB 14/12 · 6H', local: 'Lago Assary, Votuporanga' } },
      { id: 'venda', layout: 'cta', theme: 'venda', c: { titulo: 'Vagas abertas na assessoria', texto: 'Online ou presencial. Toque no link e fale comigo.', link: 'Toque no link' } },
    ],
  },
  {
    id: 'capas-reels', titulo: 'Capas de Reels', format: 'vertical', pages: [
      { id: 'dica', layout: 'capa', theme: 'dicas', c: { etiqueta: 'Dica de treino', titulo: 'Como respirar correndo' } },
      { id: 'resultado', layout: 'resultado', theme: 'resultados', photo: FOTO.reelsResultado, c: { etiqueta: 'Resultado', nome: 'Meia maratona de Rio Preto', tempo: '1:42:05' } },
      { id: 'evento', layout: 'evento', theme: 'eventos', c: { etiqueta: 'Como foi', titulo: 'Treinão do Lago', data: 'SÁB 14/12', local: 'Lago Assary, Votuporanga' } },
      { id: 'venda', layout: 'capa', theme: 'venda', c: { etiqueta: 'Assessoria de Corrida', titulo: 'Por que treinar com a Karina' } },
    ],
  },
];
