// Peças de campanha feitas com os layouts do kit (não fazem parte dos 5 modelos).
// Gerar: node scripts/kit/build.js --campanha=<id>  →  assets/marca/kit/campanhas/<id>.pptx
module.exports = [
  {
    id: 'carrossel-corrida-iniciante', titulo: 'Carrossel Corrida Iniciante', format: 'feed', pages: [
      { id: 'capa', layout: 'capa', theme: 'eventos', c: { etiqueta: 'Turma presencial · Votuporanga', titulo: 'Comece a correr do zero', texto: 'Com a Karina, toda segunda às 18h30.', dica: 'Arrasta para o lado' } },
      { id: 'dor', layout: 'texto', theme: 'dicas', c: { etiqueta: 'Já aconteceu com você?', titulo: 'Tentou correr e desistiu?', texto: 'Cansou rápido, sentiu dor ou faltou companhia. Não é falta de jeito: é falta de orientação.' } },
      { id: 'como-funciona', layout: 'texto', theme: 'dicas', c: { etiqueta: 'Como funciona', titulo: '3 treinos por semana', texto: 'Segunda, 18h30: treino com a Karina\n\n2 treinos online no app Treinus\n\nAcesso ao Portal do Atleta KF' } },
      { id: 'turma', layout: 'resultado', theme: 'resultados', photo: 'assets/img/presencial-iniciante/treino-grupo-votuporanga.webp', c: { etiqueta: 'Treino em grupo', nome: 'Toda segunda · Votuporanga', tempo: '18H30' } },
      { id: 'por-que-grupo', layout: 'planos', theme: 'venda', c: { etiqueta: 'Por que em grupo', titulo: 'Junto fica mais fácil', bloco1: 'Técnica corrigida na hora', texto1: 'A Karina olha sua passada e postura de perto, antes de um vício virar dor.', bloco2: 'Evolução no seu ritmo', texto2: 'Começa alternando caminhada e corrida leve e aumenta aos poucos.' } },
      { id: 'oferta', layout: 'oferta', theme: 'venda', c: { etiqueta: 'Presencial Iniciante', titulo: '1ª mensalidade R$ 150', texto: 'Depois, R$ 200/mês\nInício em 11/01/2027\nVagas limitadas', cta: 'Link na bio' } },
      { id: 'lista-vip', layout: 'final', theme: 'eventos', c: { titulo: 'Entre na Lista VIP', texto: 'O link está na bio. É grátis e sem compromisso: você é avisado antes de todo mundo quando as vagas abrirem.' } },
    ],
  },
];
