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
  {
    id: 'carrossel-retrospectiva-2026', titulo: 'Carrossel Retrospectiva 2026', format: 'feed', pages: [
      { id: 'capa', layout: 'capa', theme: 'eventos', c: { etiqueta: 'Retrospectiva 2026', titulo: 'Seu ano foi além dos números', texto: 'O que o seu Strava não conta sobre você?', dica: 'Arrasta para o lado' } },
      { id: 'contexto', layout: 'texto', theme: 'venda', c: { etiqueta: 'O que o app mostra', titulo: 'Km, horas, pace e recordes', texto: 'Números importam. Mas será que eles contam tudo o que a corrida foi para você este ano?' } },
      { id: 'experiencias', layout: 'foto', theme: 'resultados', photo: 'assets/img/treinao-cafe-da-terra/galeria/treinao-halloween.webp', c: { etiqueta: 'Além dos quilômetros', titulo: 'Quantas pessoas novas você conheceu?', texto: 'Quantos lugares descobriu correndo? Quantas histórias viveu pelo caminho?' } },
      { id: 'superacao', layout: 'foto', theme: 'resultados', photo: 'assets/marca/kit/campanhas/fotos/aluna-chegada.jpg', c: { etiqueta: 'Além dos recordes', titulo: 'Quantas vezes você se surpreendeu?', texto: 'A primeira vez numa distância nova. O desafio que parecia impossível. O dia em que quis parar e continuou.' } },
      { id: 'reflexao', layout: 'texto', theme: 'venda', c: { etiqueta: 'A pergunta mais importante', titulo: 'Você é a mesma pessoa de janeiro?', texto: 'O que a corrida mudou em você?' } },
      { id: 'conceito', layout: 'final', theme: 'dicas', c: { titulo: 'Nem toda conquista cabe no Strava', texto: 'Algumas estão nas amizades, na coragem e na pessoa que você se tornou no caminho.' } },
      { id: 'interacao', layout: 'final', theme: 'eventos', c: { titulo: 'O que a corrida te trouxe em 2026?', texto: 'Conta aqui nos comentários.' } },
    ],
  },
  {
    id: 'carrossel-janeiro-base-2027', titulo: 'Carrossel Janeiro é Base 2027', format: 'feed', pages: [
      { id: 'capa', layout: 'capa', theme: 'eventos', c: { etiqueta: 'Começa 2027', titulo: '3 erros de quem volta a correr em janeiro', texto: 'E o que fazer no lugar de cada um.', dica: 'Arrasta para o lado' } },
      { id: 'base', layout: 'texto', theme: 'dicas', c: { etiqueta: 'Antes de tudo', titulo: 'Janeiro é mês de base', texto: 'É agora que o corpo se prepara para aguentar o ano: volume leve, técnica e fortalecimento. Quem pula essa fase costuma parar em março.' } },
      { id: 'erro-1', layout: 'interna', theme: 'venda', c: { numero: '01', titulo: 'Voltar no volume de antes das festas', texto: 'O corpo não está no mesmo ponto de dezembro. No lugar: recomece com menos e aumente aos poucos, semana a semana.' } },
      { id: 'erro-2', layout: 'interna', theme: 'venda', c: { numero: '02', titulo: 'Deixar o fortalecimento para depois', texto: 'É ele que protege joelho, quadril e tornozelo quando o volume subir. No lugar: duas sessões por semana desde a primeira.' } },
      { id: 'erro-3', layout: 'interna', theme: 'venda', c: { numero: '03', titulo: 'Querer o pace do melhor momento de 2026', texto: 'O ritmo volta com a base, não com a pressa. No lugar: treinos leves, em ritmo de conversa, até o corpo responder.' } },
      { id: 'resultado', layout: 'foto', theme: 'resultados', photo: 'assets/img/treinao-cafe-da-terra/galeria/treinao-lago-assary.webp', c: { etiqueta: 'O que a base constrói', titulo: 'Um corpo pronto para o ano todo', texto: 'Menos lesão, mais constância e uma evolução que dura até dezembro.' } },
      { id: 'final', layout: 'final', theme: 'eventos', c: { titulo: 'Em qual desses erros você já caiu?', texto: 'Conta aqui nos comentários e salve para lembrar quando bater a pressa.' } },
    ],
  },
];
