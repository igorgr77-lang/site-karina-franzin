const fs = require('fs');
const path = require('path');
const https = require('https');

// Tenta carregar a biblioteca Sharp de forma opcional (fallback amigável se não estiver instalado)
let sharp;
try {
    sharp = require('sharp');
} catch (e) {
    console.warn('   ⚠️ Aviso: Biblioteca "sharp" não encontrada. As imagens do blog serão salvas no formato original sem conversão para WebP. (Rode "npm install" para habilitar a otimização)');
}

// ============================================
// CONFIGURAÇÕES E CREDENCIAIS
// ============================================
const CONFIG_PATH = path.join(__dirname, 'js', 'supabase-config.js');
const IMAGES_DIR = path.join(__dirname, 'assets', 'img', 'blog');
const BLOG_DIR = path.join(__dirname, 'blog');

// Criar pastas de destino se não existirem
if (!fs.existsSync(IMAGES_DIR)) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
}

// 1. Ler credenciais do Supabase (priorizando variáveis de ambiente)
let SUPABASE_URL = process.env.SUPABASE_URL;
let SUPABASE_ANON_KEY = process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY;

if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    console.log('✅ Credenciais do Supabase carregadas com sucesso a partir de variáveis de ambiente.');
} else {
    console.log('🔍 Lendo credenciais do Supabase de supabase-config.js...');
    if (!fs.existsSync(CONFIG_PATH)) {
        console.error('❌ Erro: Credenciais do Supabase não encontradas em variáveis de ambiente nem em js/supabase-config.js.');
        process.exit(1);
    }
    
    const configContent = fs.readFileSync(CONFIG_PATH, 'utf8');
    const urlMatch = configContent.match(/SUPABASE_URL\s*=\s*['"]([^'"]+)['"]/);
    const keyMatch = configContent.match(/SUPABASE_ANON_KEY\s*=\s*['"]([^'"]+)['"]/);
    
    if (!urlMatch || !keyMatch) {
        console.error('❌ Erro: Não foi possível extrair as credenciais do arquivo supabase-config.js.');
        process.exit(1);
    }
    
    SUPABASE_URL = urlMatch[1];
    SUPABASE_ANON_KEY = keyMatch[1];
}

console.log(`✅ Conectando à URL: ${SUPABASE_URL}`);

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

// Fazer requisição GET HTTP/HTTPS
function fetchGet(url, headers = {}) {
    return new Promise((resolve, reject) => {
        https.get(url, { headers }, (res) => {
            res.setEncoding('utf8');
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    resolve(JSON.parse(data));
                } else {
                    reject(new Error(`Erro HTTP ${res.statusCode}: ${data}`));
                }
            });
        }).on('error', reject);
    });
}

// Baixar e salvar arquivo localmente
function downloadFile(url, destPath) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(destPath);
        https.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`Erro ao baixar arquivo (Status ${response.statusCode})`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close(resolve);
            });
        }).on('error', (err) => {
            fs.unlink(destPath, () => {});
            reject(err);
        });
    });
}

// Formatar data em português
function formatarData(dataISO) {
    const data = new Date(dataISO);
    const meses = [
        'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
        'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
    ];
    return `${data.getDate()} de ${meses[data.getMonth()]} de ${data.getFullYear()}`;
}

// Calcular tempo estimado de leitura
function calcularTempoLeitura(conteudoHtml) {
    if (!conteudoHtml) return 1;
    const textoLimpo = conteudoHtml.replace(/<[^>]*>/g, '');
    const palavras = textoLimpo.trim().split(/\s+/).filter(p => p.length > 0);
    const totalPalavras = palavras.length;
    return Math.max(1, Math.ceil(totalPalavras / 200));
}

// Processar e baixar imagens do Supabase
async function processarImagem(urlOriginal, slug, prefixo) {
    if (!urlOriginal) return '';
    
    // Verifica se a imagem é do storage do Supabase
    if (urlOriginal.includes('/storage/v1/object/public/blog-images/')) {
        try {
            // Extrai o nome do arquivo da URL original
            const urlParts = urlOriginal.split('/');
            const originalFileName = urlParts[urlParts.length - 1];
            const ext = path.extname(originalFileName);
            const isWebp = ext.toLowerCase() === '.webp';
            
            if (!sharp || isWebp) {
                // Sem sharp ou já é WebP original -> fluxo normal sem conversão
                const destPath = path.join(IMAGES_DIR, originalFileName);
                const relativePath = `/assets/img/blog/${originalFileName}`;
                
                if (!fs.existsSync(destPath)) {
                    console.log(`   📥 Baixando imagem: ${originalFileName}...`);
                    await downloadFile(urlOriginal, destPath);
                    console.log(`   ✅ Salva em assets/img/blog/${originalFileName}`);
                } else {
                    console.log(`   ✔️ Imagem já existe localmente: ${originalFileName}`);
                }
                
                return relativePath;
            } else {
                // Com sharp e não é WebP -> converte para WebP para economizar espaço
                const webpFileName = originalFileName.substring(0, originalFileName.length - ext.length) + '.webp';
                const webpPath = path.join(IMAGES_DIR, webpFileName);
                const relativePath = `/assets/img/blog/${webpFileName}`;
                
                if (!fs.existsSync(webpPath)) {
                    const tempPath = path.join(IMAGES_DIR, `temp-${originalFileName}`);
                    console.log(`   📥 Baixando imagem original: ${originalFileName}...`);
                    await downloadFile(urlOriginal, tempPath);
                    
                    console.log(`   🖼️ Convertendo para WebP: ${webpFileName}...`);
                    await sharp(tempPath)
                        .webp({ quality: 85 })
                        .toFile(webpPath);
                    
                    try {
                        fs.unlinkSync(tempPath);
                    } catch (e) {}
                    console.log(`   ✅ Salva e otimizada em WebP: assets/img/blog/${webpFileName}`);
                } else {
                    console.log(`   ✔️ Imagem WebP já existe localmente: ${webpFileName}`);
                }
                
                return relativePath;
            }
        } catch (err) {
            console.error(`   ⚠️ Falha ao processar imagem do Supabase (${urlOriginal}):`, err.message);
            return urlOriginal; // Mantém a URL original se falhar
        }
    }
    
    return urlOriginal; // Retorna normal se não for do Supabase
}

// Limpar invólucros HTML legados e tags órfãs do banco de dados
function limparConteudoArtigo(html) {
    if (!html) return '';
    let limpo = html.trim();

    // 1. Remover invólucro legado do início se existir
    // Esse invólucro geralmente se parece com:
    // <article class="article-single"><div class="container"><div class="article-body">
    const regexInicio = /^\s*<article[^>]*>\s*<div[^>]*container[^>]*>\s*(?:<div[^>]*article-head[^>]*>[\s\S]*?<\/div>\s*)?<div[^>]*article-body[^>]*>/i;
    if (regexInicio.test(limpo)) {
        limpo = limpo.replace(regexInicio, '');
        // Se removeu o wrapper de início, removemos também o wrapper de fechamento correspondente do fim
        limpo = limpo.replace(/<\/div>\s*<\/div>\s*<\/article>\s*<\/div>\s*$/i, '');
        limpo = limpo.replace(/<\/div>\s*<\/div>\s*<\/article>\s*$/i, '');
    }

    // 2. Remover quaisquer tags de fechamento órfãs residuais no final do HTML
    // (comum quando o conteúdo do banco tem </div> extra que fecha a div do template)
    // Vamos remover repetidamente </div> ou </article> do final se eles não tiverem correspondentes abertos no conteúdo restante
    while (true) {
        limpo = limpo.trim();
        if (limpo.endsWith('</div>')) {
            const divsAbertas = (limpo.match(/<div[^>]*>/ig) || []).length;
            const divsFechadas = (limpo.match(/<\/div>/ig) || []).length;
            if (divsFechadas > divsAbertas) {
                limpo = limpo.substring(0, limpo.lastIndexOf('</div>')).trim();
                continue;
            }
        }
        if (limpo.endsWith('</article>')) {
            const artAbertos = (limpo.match(/<article[^>]*>/ig) || []).length;
            const artFechados = (limpo.match(/<\/article>/ig) || []).length;
            if (artFechados > artAbertos) {
                limpo = limpo.substring(0, limpo.lastIndexOf('</article>')).trim();
                continue;
            }
        }
        break;
    }

    return limpo;
}

// Google Analytics e Microsoft Clarity NÃO são mais injetados aqui: cada página
// carrega /js/analytics.js, que só ativa o Clarity depois do aceite de cookies (LGPD).

// ============================================
// BLOCOS DOS POSTS DE INICIANTE
// ============================================
// Inseridos no build (e não no Supabase) para levar quem chega pelo Google até /comece-a-correr/
// e deixar claro que o plano gratuito é genérico. Se o texto âncora mudar no editor, o bloco
// daquele ponto deixa de entrar e o build avisa.
const UTM_PLANO_5KM = 'utm_source=blog&amp;utm_medium=article_aviso&amp;utm_campaign=plano-de-treino-para-correr-5km-em-8-semanas-iniciantes';

function notaComeceACorrer(texto, linkTexto, origem) {
    return `<p class="article-nota">👟 ${texto} <a href="/comece-a-correr/?origem=${origem}">${linkTexto}</a></p>\n`;
}

const BLOCOS_INICIANTE = {
    'como-comecar-a-correr-do-zero': {
        inicio: notaComeceACorrer('Quer um caminho guiado?', 'Veja o guia Comece a Correr e descubra por onde começar', 'blog-correr-do-zero')
    },
    'erros-comuns-corrida-iniciantes': {
        inicio: notaComeceACorrer('Novo na corrida?', 'Comece por aqui: descubra o melhor caminho para você', 'blog-erros-comuns')
    },
    'plano-de-treino-para-correr-5km-em-8-semanas-iniciantes': {
        inicio: notaComeceACorrer('Novo na corrida?', 'Comece por aqui: descubra o melhor caminho para você', 'blog-plano-5km'),
        depois: [
            {
                ancora: '<h2>Planilha Completa de 8 Semanas</h2>',
                html: `
<div class="article-aviso">
    <p class="article-aviso-titulo">⚠️ Antes de começar: este é um plano genérico</p>
    <p>Ele foi pensado para um iniciante "médio". Na prática, cada corpo responde de um jeito: tem quem precise repetir semanas, quem sinta dor na canela ou no joelho e quem precise encaixar os treinos numa rotina apertada. Use o plano como guia e respeite os sinais do seu corpo.</p>
</div>`
            },
            {
                ancora: '<p><em>Esta semana é mais leve para permitir recuperação e adaptação!</em></p>',
                html: `
<div class="article-aviso">
    <p class="article-aviso-titulo">Travou em alguma semana? Isso é normal.</p>
    <p>Muita gente empaca entre a semana 3 e a 5: o fôlego não acompanha, aparece uma dor ou a rotina aperta e os treinos começam a falhar. É exatamente nessa hora que ter uma treinadora faz diferença: o plano é ajustado para você, em vez de você tentar se encaixar no plano.</p>
    <p>Em Votuporanga, a <a href="/corrida-iniciante-votuporanga/?${UTM_PLANO_5KM}#lista-vip" onclick="if (typeof gtag === 'function') gtag('event', 'click_lista_vip_blog', { lista: 'presencial_iniciante', content_id: 'plano-5km-aviso-meio' })">turma presencial para iniciantes</a> começa em 11/01/2027. De qualquer cidade, conheça a <a href="/planos/?${UTM_PLANO_5KM}">assessoria online</a>.</p>
</div>`
            }
        ],
        fim: `
<p>E lembre: este plano é um ponto de partida. Se quiser chegar aos 5km com um treino ajustado à sua rotina, ao seu corpo e ao seu ritmo, e com alguém acompanhando cada semana, é para isso que existe a assessoria. Se ainda está em dúvida sobre por onde começar, <a href="/comece-a-correr/?origem=blog-plano-5km#quiz">faça o quiz "Por onde eu começo?"</a>.</p>`
    }
};

function aplicarBlocosIniciante(slug, html) {
    const blocos = BLOCOS_INICIANTE[slug];
    if (!blocos) return html;
    let out = html;
    for (const { ancora, html: bloco } of (blocos.depois || [])) {
        if (out.includes(ancora)) {
            out = out.replace(ancora, ancora + bloco);
        } else {
            console.warn(`   ⚠️ Bloco de iniciante não inserido em "${slug}": texto âncora não encontrado (${ancora.slice(0, 50)}...)`);
        }
    }
    if (blocos.inicio) out = blocos.inicio + out;
    if (blocos.fim) out = out + blocos.fim;
    return out;
}

// ============================================
// CORE BUILD PIPELINE
// ============================================
async function build() {
    try {
        // Ler componentes globais para injeção automática nas páginas
        console.log('📂 Lendo componentes unificados (navbar e rodapé)...');
        const navbarHtml = fs.readFileSync(path.join(__dirname, 'components', 'navbar.html'), 'utf8');
        const footerHtml = fs.readFileSync(path.join(__dirname, 'components', 'footer.html'), 'utf8');

        function compilePageComponents(htmlContent, isHomepage = false) {
            let compiled = htmlContent;
            const navbarClass = isHomepage ? 'navbar-transparent' : 'navbar-scrolled';
            const compiledNavbar = navbarHtml.replace('{{NAVBAR_CLASS}}', navbarClass);
            compiled = compiled.replace('<!-- NAVBAR_PLACEHOLDER -->', compiledNavbar);
            compiled = compiled.replace('<!-- FOOTER_PLACEHOLDER -->', footerHtml);
            return autoVersion(compiled);
        }

        // Versão automática dos arquivos (cache): todo href/src local com "?v=" recebe um código
        // calculado pelo CONTEÚDO do arquivo. Mudou o arquivo, muda o código e o navegador baixa de
        // novo; não mudou, o código fica igual e o cache continua valendo. Não precisa subir à mão.
        // Caminhos relativos (../css/styles.css) são resolvidos a partir da pasta da página quando ela
        // é conhecida (páginas estáticas, ex.: admin/) e, senão, a partir da raiz do site.
        const versionCache = new Map();
        function fileVersion(assetPath, baseDir) {
            const candidates = [];
            if (baseDir && !assetPath.startsWith('/')) candidates.push(path.resolve(baseDir, assetPath));
            candidates.push(path.join(__dirname, assetPath.replace(/^(\.\.?\/)+/, '').replace(/^\//, '')));
            const full = candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
            if (!full) return null;
            if (versionCache.has(full)) return versionCache.get(full);
            const v = require('crypto').createHash('md5').update(fs.readFileSync(full)).digest('hex').slice(0, 8);
            versionCache.set(full, v);
            return v;
        }
        function autoVersion(html, baseDir) {
            return html.replace(/((?:href|src)=["'])([^"'?#]+)\?v=[^"'#]*(["'#])/g, (m, attr, assetPath, end) => {
                if (/^(https?:)?\/\//i.test(assetPath)) return m; // arquivos de outros sites ficam como estão
                const v = fileVersion(assetPath, baseDir);
                if (!v) {
                    console.warn(`   ⚠️ Versão automática: arquivo não encontrado para "${assetPath}" (mantido como está)`);
                    return m;
                }
                return `${attr}${assetPath}?v=${v}${end}`;
            });
        }

        // Página do Desafio 30 dias (desafio/). À parte para dar para compilar só ela: node build-blog.js desafio
        function compilarDesafio() {
            const dir = path.join(__dirname, 'desafio');
            if (!fs.existsSync(dir)) return;
            for (const file of fs.readdirSync(dir)) {
                if (!file.endsWith('.template.html')) continue;
                const outputName = file.replace('.template.html', '.html');
                const html = compilePageComponents(fs.readFileSync(path.join(dir, file), 'utf8'), false);
                fs.writeFileSync(path.join(dir, outputName), html, 'utf8');
                console.log(`💾 Página desafio/${outputName} compilada.`);
            }
        }
        if (process.argv[2] === 'desafio') return compilarDesafio();

        console.log('\n🚀 Iniciando carregamento de artigos do Supabase...');
        const apiHeaders = {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        };
        
        let artigos = [];
        try {
            const queryUrl = `${SUPABASE_URL}/rest/v1/artigos?publicado=eq.true&order=data_publicacao.desc`;
            artigos = await fetchGet(queryUrl, apiHeaders);
            console.log(`✅ Carregados ${artigos.length} artigos publicados.`);
        } catch (err) {
            console.warn(`⚠️ Não foi possível conectar ao Supabase (${err.message}). Continuando compilação das páginas estáticas e eventos...`);
        }
        
        // Ler templates
        const artigoTemplatePath = path.join(BLOG_DIR, 'artigo.template.html');
        const indexTemplatePath = path.join(BLOG_DIR, 'index.template.html');
        
        if (!fs.existsSync(artigoTemplatePath) || !fs.existsSync(indexTemplatePath)) {
            console.error('❌ Erro: Templates artigo.template.html ou index.template.html não encontrados em /blog/');
            process.exit(1);
        }
        
        const artigoTemplate = fs.readFileSync(artigoTemplatePath, 'utf8');
        const indexTemplate = fs.readFileSync(indexTemplatePath, 'utf8');
        
        const cardsHtmlArray = [];
        
        // Processar cada artigo
        for (const artigo of artigos) {
            console.log(`\n📦 Processando artigo: "${artigo.titulo}" (slug: ${artigo.slug})...`);
            
            // 1. Processar imagens de cabeçalho e card
            const localCardImg = await processarImagem(artigo.imagem_card, artigo.slug, 'card');
            const localHeaderImg = await processarImagem(artigo.imagem_cabecalho, artigo.slug, 'header');
            
            // 2. Processar imagens no corpo do conteúdo
            let conteudoProcessado = limparConteudoArtigo(artigo.conteudo || '');
            const imgRegex = /https:\/\/[a-z0-9.]+\/storage\/v1\/object\/public\/blog-images\/[a-zA-Z0-9._%-]+/g;
            const matches = conteudoProcessado.match(imgRegex) || [];
            
            if (matches.length > 0) {
                console.log(`   🖼️ Encontradas ${matches.length} imagens no corpo do artigo.`);
                for (const imgUrl of matches) {
                    const localUrl = await processarImagem(imgUrl, artigo.slug, 'body');
                    conteudoProcessado = conteudoProcessado.replace(imgUrl, localUrl);
                }
            }
            
            // 2b. Blocos extras dos posts de iniciante (link para /comece-a-correr/ e avisos do plano)
            conteudoProcessado = aplicarBlocosIniciante(artigo.slug, conteudoProcessado);

            // 3. Informações de Data e Leitura
            const dataFormatada = formatarData(artigo.data_publicacao);
            const tempoLeitura = calcularTempoLeitura(conteudoProcessado);
            const categoria = (artigo.palavras_chave && artigo.palavras_chave[0]) 
                ? artigo.palavras_chave[0].toUpperCase() 
                : 'CORRIDA';
            const keywords = (artigo.palavras_chave) ? artigo.palavras_chave.join(', ') : 'corrida, assessoria';
            const metaDescription = artigo.meta_description || artigo.resumo;
            const metaTitulo = artigo.meta_titulo || artigo.titulo;
            const autor = artigo.autor || 'Karina Franzin';
            
            // Schema JSON
            const schemaObj = {
                "@context": "https://schema.org",
                "@type": "BlogPosting",
                "headline": artigo.titulo,
                "description": metaDescription,
                "image": `https://karinafranzin.com.br${localCardImg}`,
                "author": {
                    "@type": "Person",
                    "name": autor,
                    "jobTitle": "Graduada em Educação Física e Fisioterapeuta",
                    "description": "Graduada em Educação Física e Fisioterapia. Com mais de 14 anos de experiência na corrida de rua, ajuda atletas de todos os níveis a alcançarem seus objetivos com segurança. Como especialista em periodização esportiva, desenvolve planos sob medida focados em evolução contínua, técnica e longevidade no esporte. CREF 116683-G/SP.",
                    "knowsAbout": [
                        "Corrida de rua",
                        "Fisioterapia esportiva",
                        "Biomecânica",
                        "Treinamento esportivo",
                        "Prevenção de lesões"
                    ]
                },
                "publisher": {
                    "@type": "Organization",
                    "name": "Karina Franzin Assessoria de Corrida",
                    "logo": {
                        "@type": "ImageObject",
                        "url": "https://karinafranzin.com.br/assets/img/KarinaFranzin80.webp"
                    }
                },
                "datePublished": artigo.data_publicacao,
                "mainEntityOfPage": {
                    "@type": "WebPage",
                    "@id": `https://karinafranzin.com.br/blog/${artigo.slug}/`
                }
            };
            const schemaJson = JSON.stringify(schemaObj, null, 2);
            
            // 4. Substituir placeholders no artigo
            let htmlArtigo = artigoTemplate
                .replace(/{{TITULO}}/g, artigo.titulo)
                .replace(/{{META_TITULO}}/g, metaTitulo)
                .replace(/{{SLUG}}/g, artigo.slug)
                .replace(/{{META_DESCRIPTION}}/g, metaDescription)
                .replace(/{{KEYWORDS}}/g, keywords)
                .replace(/{{CATEGORIA}}/g, categoria)
                .replace(/{{DATA_FORMATADA}}/g, dataFormatada)
                .replace(/{{TEMPO_LEITURA}}/g, tempoLeitura)
                .replace(/{{AUTOR}}/g, autor)
                .replace(/{{CONTEUDO}}/g, conteudoProcessado)
                .replace(/{{IMAGEM_CARD}}/g, `https://karinafranzin.com.br${localCardImg}`)
                .replace(/{{SCHEMA_JSON}}/g, schemaJson);
                
            // Subtítulo
            if (artigo.subtitulo) {
                htmlArtigo = htmlArtigo
                    .replace(/{{SUBTITLE}}/g, artigo.subtitulo)
                    .replace(/{{SUBTITLE_STYLE}}/g, '');
            } else {
                htmlArtigo = htmlArtigo
                    .replace(/{{SUBTITLE}}/g, '')
                    .replace(/{{SUBTITLE_STYLE}}/g, 'display: none;');
            }
            
            // 5. Compilar componentes globais e salvar arquivo estático do artigo
            htmlArtigo = compilePageComponents(htmlArtigo, false);
            const artigoPasta = path.join(BLOG_DIR, artigo.slug);
            if (!fs.existsSync(artigoPasta)) {
                fs.mkdirSync(artigoPasta, { recursive: true });
            }
            fs.writeFileSync(path.join(artigoPasta, 'index.html'), htmlArtigo, 'utf8');
            console.log(`   💾 Artigo estático gerado em: blog/${artigo.slug}/index.html`);
            
            // 6. Gerar markup do card para a listagem
            const cardHtml = `
        <a href="/blog/${artigo.slug}/" class="article-card-link">
            <article class="article-card">
                <div class="article-image">
                    <img src="${localCardImg}" alt="${artigo.titulo}" loading="lazy">
                </div>
                <div class="article-content">
                    <span class="article-category">${categoria.charAt(0) + categoria.slice(1).toLowerCase()}</span>
                    <h2 class="article-title">${artigo.titulo}</h2>
                    <p class="article-excerpt">${artigo.resumo}</p>
                    <div class="article-meta">
                        <span class="article-date">📅 ${dataFormatada}</span>
                        <span class="article-reading-time">⏱️ ${tempoLeitura} min de leitura</span>
                    </div>
                    <span class="article-link">Ler artigo completo →</span>
                </div>
            </article>
        </a>`;
            cardsHtmlArray.push(cardHtml);
        }
        
        // GERAR PÁGINA DE LISTAGEM (blog/index.html)
        if (artigos.length > 0) {
            console.log('\n🗂️ Atualizando página principal do blog a partir do Supabase...');
            let htmlIndex = indexTemplate
                .replace('<!-- ARTICLES_GRID_PLACEHOLDER -->', cardsHtmlArray.join('\n'))
                .replace('<!-- ARTICLES_NO_ARTICLES_PLACEHOLDER -->', '');
            
            htmlIndex = compilePageComponents(htmlIndex, false);
            fs.writeFileSync(path.join(BLOG_DIR, 'index.html'), htmlIndex, 'utf8');
            console.log('💾 Listagem estática atualizada em: blog/index.html');
        } else {
            console.log('\n🗂️ Modo Offline: Mantendo blog/index.html existente sem alterações.');
        }
        
        // ============================================
        // COMPILAR OUTRAS PÁGINAS DO SITE
        // ============================================
        console.log('\n🏠 Compilando demais páginas do site...');
        
        // 1. Homepage (index.html) - transparente
        const rootIndexTemplatePath = path.join(__dirname, 'index.template.html');
        if (fs.existsSync(rootIndexTemplatePath)) {
            let htmlRootIndex = fs.readFileSync(rootIndexTemplatePath, 'utf8');
            htmlRootIndex = compilePageComponents(htmlRootIndex, true);
            fs.writeFileSync(path.join(__dirname, 'index.html'), htmlRootIndex, 'utf8');
            console.log('💾 Homepage compilada com sucesso em: index.html');
        }

        // 1.1 Custom 404 Page (404.html) - escura
        const root404TemplatePath = path.join(__dirname, '404.template.html');
        if (fs.existsSync(root404TemplatePath)) {
            let html404 = fs.readFileSync(root404TemplatePath, 'utf8');
            html404 = compilePageComponents(html404, false);
            fs.writeFileSync(path.join(__dirname, '404.html'), html404, 'utf8');
            console.log('💾 Página 404 compilada com sucesso em: 404.html');
        }
        
        // 2. Eventos (eventos/index.html) - escura
        const eventosTemplatePath = path.join(__dirname, 'eventos', 'index.template.html');
        if (fs.existsSync(eventosTemplatePath)) {
            let htmlEventos = fs.readFileSync(eventosTemplatePath, 'utf8');
            htmlEventos = compilePageComponents(htmlEventos, false);
            fs.writeFileSync(path.join(__dirname, 'eventos', 'index.html'), htmlEventos, 'utf8');
            console.log('💾 Página de Eventos compilada com sucesso em: eventos/index.html');
        }
        
        // 3. Cupons (cupons/index.html) - escura
        const cuponsTemplatePath = path.join(__dirname, 'cupons', 'index.template.html');
        if (fs.existsSync(cuponsTemplatePath)) {
            let htmlCupons = fs.readFileSync(cuponsTemplatePath, 'utf8');
            htmlCupons = compilePageComponents(htmlCupons, false);
            fs.writeFileSync(path.join(__dirname, 'cupons', 'index.html'), htmlCupons, 'utf8');
            console.log('💾 Página de Cupons compilada com sucesso em: cupons/index.html');
        }

        // 3.1.5 Página Local de Corrida em Votuporanga (corrida-votuporanga/index.html) - escura
        const localVotuporangaTemplatePath = path.join(__dirname, 'corrida-votuporanga', 'index.template.html');
        if (fs.existsSync(localVotuporangaTemplatePath)) {
            let htmlVotuporanga = fs.readFileSync(localVotuporangaTemplatePath, 'utf8');
            htmlVotuporanga = compilePageComponents(htmlVotuporanga, false);
            fs.writeFileSync(path.join(__dirname, 'corrida-votuporanga', 'index.html'), htmlVotuporanga, 'utf8');
            console.log('💾 Página local de Corrida em Votuporanga compilada com sucesso em: corrida-votuporanga/index.html');
        }

        // 3.1.55 Página de Vendas Local de Corrida em Três Lagoas (corrida-tres-lagoas/index.html) - escura, trafego pago
        const localTresLagoasTemplatePath = path.join(__dirname, 'corrida-tres-lagoas', 'index.template.html');
        if (fs.existsSync(localTresLagoasTemplatePath)) {
            let htmlTresLagoas = fs.readFileSync(localTresLagoasTemplatePath, 'utf8');
            htmlTresLagoas = compilePageComponents(htmlTresLagoas, false);
            fs.writeFileSync(path.join(__dirname, 'corrida-tres-lagoas', 'index.html'), htmlTresLagoas, 'utf8');
            console.log('💾 Página de vendas de Corrida em Três Lagoas compilada com sucesso em: corrida-tres-lagoas/index.html');
        }

        // 3.1.58 Página Pública "Minha História" (minha-historia/index.html) - conteúdo institucional/orgânico,
        // entra em sitemap.xml e llms.txt (diferente das páginas de campanha de tráfego pago)
        const minhaHistoriaTemplatePath = path.join(__dirname, 'minha-historia', 'index.template.html');
        if (fs.existsSync(minhaHistoriaTemplatePath)) {
            let htmlMinhaHistoria = fs.readFileSync(minhaHistoriaTemplatePath, 'utf8');
            htmlMinhaHistoria = compilePageComponents(htmlMinhaHistoria, false);
            fs.writeFileSync(path.join(__dirname, 'minha-historia', 'index.html'), htmlMinhaHistoria, 'utf8');
            console.log('💾 Página "Minha História" compilada com sucesso em: minha-historia/index.html');
        }

        // 3.1.57 Página de Vendas Estadual de Corrida em Mato Grosso (corrida-mato-grosso/index.html) - escura, trafego pago
        const localMatoGrossoTemplatePath = path.join(__dirname, 'corrida-mato-grosso', 'index.template.html');
        if (fs.existsSync(localMatoGrossoTemplatePath)) {
            let htmlMatoGrosso = fs.readFileSync(localMatoGrossoTemplatePath, 'utf8');
            htmlMatoGrosso = compilePageComponents(htmlMatoGrosso, false);
            fs.writeFileSync(path.join(__dirname, 'corrida-mato-grosso', 'index.html'), htmlMatoGrosso, 'utf8');
            console.log('💾 Página de vendas de Corrida em Mato Grosso compilada com sucesso em: corrida-mato-grosso/index.html');
        }

        // 3.1.56 Página de Checkout PIX de Combos Promocionais (combo-pix/index.html) - NÃO divulgada,
        // acesso só por link direto enviado manualmente pela Karina. Não entra em sitemap.xml nem llms.txt.
        const comboPixTemplatePath = path.join(__dirname, 'combo-pix', 'index.template.html');
        if (fs.existsSync(comboPixTemplatePath)) {
            let htmlComboPix = fs.readFileSync(comboPixTemplatePath, 'utf8');
            htmlComboPix = compilePageComponents(htmlComboPix, false);
            fs.writeFileSync(path.join(__dirname, 'combo-pix', 'index.html'), htmlComboPix, 'utf8');
            console.log('💾 Página de checkout PIX de combos compilada com sucesso em: combo-pix/index.html');
        }

        // 3.1.6 Página do Portal do Atleta KF (portal-do-atleta/index.html) - escura
        const portalAtletaTemplatePath = path.join(__dirname, 'portal-do-atleta', 'index.template.html');
        if (fs.existsSync(portalAtletaTemplatePath)) {
            let htmlPortalAtleta = fs.readFileSync(portalAtletaTemplatePath, 'utf8');
            htmlPortalAtleta = compilePageComponents(htmlPortalAtleta, false);
            fs.writeFileSync(path.join(__dirname, 'portal-do-atleta', 'index.html'), htmlPortalAtleta, 'utf8');
            console.log('💾 Página do Portal do Atleta KF compilada com sucesso em: portal-do-atleta/index.html');
        }

        // 3.1.6b Página de Vendas da turma Presencial Iniciante (corrida-iniciante-votuporanga/index.html) - escura
        // Pré-lançamento: formulário da Lista VIP "presencial_iniciante" (js/waitlist.js)
        const presencialIniciantePath = path.join(__dirname, 'corrida-iniciante-votuporanga', 'index.template.html');
        if (fs.existsSync(presencialIniciantePath)) {
            let htmlPresencialIniciante = fs.readFileSync(presencialIniciantePath, 'utf8');
            htmlPresencialIniciante = compilePageComponents(htmlPresencialIniciante, false);
            fs.writeFileSync(path.join(__dirname, 'corrida-iniciante-votuporanga', 'index.html'), htmlPresencialIniciante, 'utf8');
            console.log('💾 Página da turma Presencial Iniciante compilada com sucesso em: corrida-iniciante-votuporanga/index.html');
        }

        // 3.1.6c Hub para iniciantes (comece-a-correr/index.html) - escura
        // Quiz "Por onde eu começo?", caminho até os 5 km, checklist e CTAs para o Presencial e /planos/
        const comeceACorrerPath = path.join(__dirname, 'comece-a-correr', 'index.template.html');
        if (fs.existsSync(comeceACorrerPath)) {
            let htmlComeceACorrer = fs.readFileSync(comeceACorrerPath, 'utf8');
            htmlComeceACorrer = compilePageComponents(htmlComeceACorrer, false);
            fs.writeFileSync(path.join(__dirname, 'comece-a-correr', 'index.html'), htmlComeceACorrer, 'utf8');
            console.log('💾 Página Comece a Correr compilada com sucesso em: comece-a-correr/index.html');
        }

        // 3.1.6d Área do Atleta (area-do-atleta/index.html) - escura
        // Escolha entre o Treinus (treinos) e o Portal do Atleta KF (vídeos); substitui os 2 itens de portal no menu
        const areaDoAtletaPath = path.join(__dirname, 'area-do-atleta', 'index.template.html');
        if (fs.existsSync(areaDoAtletaPath)) {
            let htmlAreaDoAtleta = fs.readFileSync(areaDoAtletaPath, 'utf8');
            htmlAreaDoAtleta = compilePageComponents(htmlAreaDoAtleta, false);
            fs.writeFileSync(path.join(__dirname, 'area-do-atleta', 'index.html'), htmlAreaDoAtleta, 'utf8');
            console.log('💾 Página Área do Atleta compilada com sucesso em: area-do-atleta/index.html');
        }

        // 3.1.7 Página de Vendas do Plano Performance (plano-performance/index.html) - escura
        // Parceria Karina Franzin + nutricionista Renan Rodrigues (treino + nutrição, trimestral no cartão)
        const planoPerformanceTemplatePath = path.join(__dirname, 'plano-performance', 'index.template.html');
        if (fs.existsSync(planoPerformanceTemplatePath)) {
            let htmlPlanoPerformance = fs.readFileSync(planoPerformanceTemplatePath, 'utf8');
            htmlPlanoPerformance = compilePageComponents(htmlPlanoPerformance, false);
            fs.writeFileSync(path.join(__dirname, 'plano-performance', 'index.html'), htmlPlanoPerformance, 'utf8');
            console.log('💾 Página do Plano Performance compilada com sucesso em: plano-performance/index.html');
        }

        // 3.1.8 Percursos / Estratégia de Prova (percursos/) - escura
        // Cada corrida é gerada a partir do estrategia.config.json + course-data.js da sua pasta,
        // usando o template único percursos/assets/corrida.template.html.
        // Os endereços antigos (/estrategia-de-prova/...) redirecionam: Worker do Cloudflare (301)
        // e, como segurança, páginas de redirecionamento em estrategia-de-prova/.
        // A página raiz recebe os cards das corridas em ordem de data. Ver scripts/estrategia-build.js.
        const estrategiaDir = path.join(__dirname, "percursos");
        await require("./scripts/estrategia-build.js").buildEstrategia({ rootDir: __dirname, compilePageComponents });

        // 3.1.9 Onde correr em Votuporanga (onde-correr-votuporanga/) - escura
        // Hub dos locais de treino + uma página por local (local.json + GPX de cada pasta).
        // Só os locais com "publicado": true entram no hub, no sitemap e no llms.txt. Ver onde-correr-votuporanga/LEIA-ME.md.
        const ondeCorrer = await require("./scripts/onde-correr-build.js").buildOndeCorrer({ rootDir: __dirname, compilePageComponents });

        // 3.2 Planos Combo (planos/*.html) - escura
        const planosComboDir = path.join(__dirname, 'planos');
        if (fs.existsSync(planosComboDir)) {
            const files = fs.readdirSync(planosComboDir);
            for (const file of files) {
                if (file.endsWith('.template.html')) {
                    const templatePath = path.join(planosComboDir, file);
                    const outputName = file.replace('.template.html', '.html');
                    let htmlContent = fs.readFileSync(templatePath, 'utf8');
                    htmlContent = compilePageComponents(htmlContent, false);
                    fs.writeFileSync(path.join(planosComboDir, outputName), htmlContent, 'utf8');
                    console.log(`💾 Página planos/${outputName} compilada com sucesso.`);
                }
            }
        }

        // 3.3 Guias em PDF (guias/index.html e guias/obrigado.html) - escura
        // Venda dos guias por Pix (js/guias.js); o PDF é entregue por e-mail pelo backend.
        const guiasDir = path.join(__dirname, 'guias');
        if (fs.existsSync(guiasDir)) {
            for (const file of fs.readdirSync(guiasDir)) {
                if (!file.endsWith('.template.html')) continue;
                const outputName = file.replace('.template.html', '.html');
                let htmlGuias = fs.readFileSync(path.join(guiasDir, file), 'utf8');
                htmlGuias = compilePageComponents(htmlGuias, false);
                fs.writeFileSync(path.join(guiasDir, outputName), htmlGuias, 'utf8');
                console.log(`💾 Página guias/${outputName} compilada com sucesso.`);
            }
        }

        // 3.4 Desafio 30 dias
        compilarDesafio();

        // 4. Compilar subpáginas de eventos individuais dinamicamente
        console.log('\n📅 Compilando subpáginas de eventos...');
        const subEventosDir = path.join(__dirname, 'eventos');
        if (fs.existsSync(subEventosDir)) {
            const itensEventos = fs.readdirSync(subEventosDir);
            for (const item of itensEventos) {
                const itemPath = path.join(subEventosDir, item);
                if (fs.statSync(itemPath).isDirectory()) {
                    const templatePath = path.join(itemPath, 'index.template.html');
                    if (fs.existsSync(templatePath)) {
                        let htmlSubEvento = fs.readFileSync(templatePath, 'utf8');
                        htmlSubEvento = compilePageComponents(htmlSubEvento, false); // escura
                        fs.writeFileSync(path.join(itemPath, 'index.html'), htmlSubEvento, 'utf8');
                        console.log(`   💾 Subpágina de Evento compilada com sucesso: eventos/${item}/index.html`);
                    }
                }
            }
        }

        // 5. Versão automática nas páginas que não saem de templates (editadas direto no arquivo).
        // O build atualiza o ?v= no próprio arquivo, com o código do conteúdo de cada CSS/JS.
        const STATIC_PAGES = [
            'admin/index.html',
            'admin/login.html',
            'admin/editor.html',
            'portifolio/index.html',
            'links/index.html',
            'estrategia-de-prova/index.html',
            'estrategia-de-prova/2-zrun-fernandopolis/index.html',
            'estrategia-de-prova/10k-novo-horizonte/index.html'
        ];
        for (const rel of STATIC_PAGES) {
            const file = path.join(__dirname, rel);
            if (!fs.existsSync(file)) continue;
            const before = fs.readFileSync(file, 'utf8');
            const after = autoVersion(before, path.dirname(file));
            if (after !== before) {
                fs.writeFileSync(file, after, 'utf8');
                console.log(`   🔖 Versão dos arquivos atualizada: ${rel}`);
            }
        }

        // ============================================
        // GERAR SITEMAP.XML
        // ============================================
        console.log('\n🗺️ Atualizando sitemap.xml...');
        const hoje = new Date().toISOString().split('T')[0];
        
        let sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url>
        <loc>https://karinafranzin.com.br/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>1.0</priority>
    </url>

    <url>
        <loc>https://karinafranzin.com.br/blog/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>0.9</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/eventos/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>0.8</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/cupons/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.5</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/planos/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.8</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/corrida-votuporanga/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.9</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/comece-a-correr/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.9</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/guias/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.7</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/desafio/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>0.8</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/area-do-atleta/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>yearly</changefreq>
        <priority>0.4</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/corrida-iniciante-votuporanga/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>0.9</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/corrida-tres-lagoas/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.7</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/corrida-mato-grosso/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.7</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/minha-historia/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.8</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/portal-do-atleta/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.9</priority>
    </url>
    <url>
        <loc>https://karinafranzin.com.br/plano-performance/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.9</priority>
    </url>
`;

        // 1. Adicionar eventos existentes fisicamente
        const eventosDir = path.join(__dirname, 'eventos');
        if (fs.existsSync(eventosDir)) {
            const itensEventos = fs.readdirSync(eventosDir);
            for (const item of itensEventos) {
                const itemPath = path.join(eventosDir, item);
                if (fs.statSync(itemPath).isDirectory() && fs.existsSync(path.join(itemPath, 'index.html'))) {
                    sitemapXml += `    <url>
        <loc>https://karinafranzin.com.br/eventos/${item}/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.8</priority>
    </url>\n`;
                }
            }
        }

        // 1.5 Estratégia de Prova: página raiz + cada corrida
        if (fs.existsSync(estrategiaDir) && fs.existsSync(path.join(estrategiaDir, "index.html"))) {
            sitemapXml += `    <url>
        <loc>https://karinafranzin.com.br/percursos/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.8</priority>
    </url>
`;
            for (const item of fs.readdirSync(estrategiaDir)) {
                const itemPath = path.join(estrategiaDir, item);
                if (fs.statSync(itemPath).isDirectory() && fs.existsSync(path.join(itemPath, "index.html"))) {
                    sitemapXml += `    <url>
        <loc>https://karinafranzin.com.br/percursos/${item}/</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.7</priority>
    </url>
`;
                }
            }
        }

        // 1.6 Onde correr em Votuporanga: hub (quando já há local publicado) + locais publicados
        if (ondeCorrer.hubIndexavel) {
            for (const loc of ["", ...ondeCorrer.publicados.map((l) => `${l.slug}/`)]) {
                sitemapXml += `    <url>
        <loc>https://karinafranzin.com.br/onde-correr-votuporanga/${loc}</loc>
        <lastmod>${hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>${loc ? '0.7' : '0.8'}</priority>
    </url>
`;
            }
        }

        // 2. Adicionar artigos dinâmicos processados
        for (const artigo of artigos) {
            sitemapXml += `    <url>
        <loc>https://karinafranzin.com.br/blog/${artigo.slug}/</loc>
        <lastmod>${artigo.data_atualizacao ? artigo.data_atualizacao.split('T')[0] : hoje}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.8</priority>
    </url>\n`;
        }

        sitemapXml += '</urlset>';
        
        fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), sitemapXml, 'utf8');
        console.log('💾 sitemap.xml atualizado com todas as novas páginas e eventos!');

        // ============================================
        // GERAR LLMS.TXT
        // ============================================
        console.log('\n🤖 Atualizando llms.txt...');

        let llmsTxt = `# Karina Franzin - Assessoria de Corrida

> Treinadora de corrida de rua e atleta de elite (14 anos de experiência, formada em Educação Física e Fisioterapia), oferecendo assessoria esportiva 100% online personalizada para corredores de todos os níveis, sediada em Votuporanga, SP.

Karina Franzin é treinadora de corrida e fisioterapeuta, campeã da Meia Maratona de Brasília (Elite) e do Pelotão Geral da Corrida de São Silvestre. Atende alunos de todo o Brasil via assessoria 100% online (planilhas semanais personalizadas pelo aplicativo Treinus, suporte via WhatsApp).

## Páginas Principais

- [Home](https://karinafranzin.com.br/): Apresentação da assessoria de corrida online, planos e metodologia da treinadora
- [Minha História](https://karinafranzin.com.br/minha-historia/): Trajetória completa de Karina Franzin, de jogadora de futebol a atleta de elite e treinadora, com linha do tempo de conquistas e reconhecimento da imprensa
- [Planos e Valores](https://karinafranzin.com.br/planos/): Planos Bronze, Prata e Ouro de assessoria de corrida 100% online, com opções mensal e combo
- [Assessoria em Votuporanga](https://karinafranzin.com.br/corrida-votuporanga/): Assessoria de corrida 100% online com conhecimento local, focada em moradores de Votuporanga e região
- [Comece a Correr](https://karinafranzin.com.br/comece-a-correr/): Guia para quem quer começar a correr do zero, com quiz "Por onde eu começo?", caminho em 3 etapas até os primeiros 5 km, checklist da 1ª semana e dúvidas comuns de iniciantes
- [Corrida para Iniciantes em Votuporanga](https://karinafranzin.com.br/corrida-iniciante-votuporanga/): Turma presencial para iniciantes (Presencial Iniciante) com treino toda segunda às 18h30 + 2 treinos online pelo Treinus e acesso ao Portal do Atleta KF; início em 11/01/2027, Lista VIP aberta
- [Assessoria em Três Lagoas](https://karinafranzin.com.br/corrida-tres-lagoas/): Assessoria de corrida 100% online com conhecimento local, focada em moradores de Três Lagoas e região
- [Assessoria no Mato Grosso](https://karinafranzin.com.br/corrida-mato-grosso/): Assessoria de corrida 100% online para corredores de Cuiabá, Várzea Grande e demais cidades do Mato Grosso
- [Portal do Atleta KF](https://karinafranzin.com.br/portal-do-atleta/): Biblioteca de vídeos de técnica, ativação muscular e mobilidade para corredores
- [Plano Performance](https://karinafranzin.com.br/plano-performance/): Treino de corrida personalizado da Karina Franzin + acompanhamento nutricional com o nutricionista Renan Rodrigues (plano trimestral)
- [Eventos](https://karinafranzin.com.br/eventos/): Treinões e provas de corrida organizados ou apoiados pela Karina Franzin
- [Percursos e Estratégia de Prova](https://karinafranzin.com.br/percursos/): Percurso das corridas da região (mapa, altimetria, subidas e descidas km a km e GPX) com calculadora gratuita de pace por trecho (ex: ZRun Night Run Fernandópolis, Corrida Passo a Passo 10K Novo Horizonte), com parciais km a km e cola de pulso
${ondeCorrer.hubIndexavel ? `- [Onde correr em Votuporanga](https://karinafranzin.com.br/onde-correr-votuporanga/): Lugares para correr em Votuporanga escolhidos pela treinadora, com percursos de treino (tiro, 5 km, 10 km, longão), mapa, altimetria, GPX e informações de piso, sombra, água e melhor horário
${ondeCorrer.publicados.map((l) => `  - [${l.nome}](https://karinafranzin.com.br/onde-correr-votuporanga/${l.slug}/): ${l.resumo}${l.percursos.length ? ` Percursos: ${l.percursos.join(", ")}.` : ""}`).join("\n")}
` : ""}- [Cupons e Benefícios](https://karinafranzin.com.br/cupons/): Descontos exclusivos para alunos em parceiros locais de Votuporanga

## Blog

`;

        for (const artigo of artigos) {
            const resumo = (artigo.resumo || artigo.meta_description || '').replace(/\s+/g, ' ').trim();
            llmsTxt += `- [${artigo.titulo.trim()}](https://karinafranzin.com.br/blog/${artigo.slug}/): ${resumo}\n`;
        }

        llmsTxt += `
## Optional

- [Termos de Serviço](https://karinafranzin.com.br/planos/termos.html): Termos de serviço e regulamento de contratação da assessoria
- [Política de Privacidade](https://karinafranzin.com.br/planos/privacidade.html): Política de privacidade e proteção de dados pessoais sob a LGPD
`;

        fs.writeFileSync(path.join(__dirname, 'llms.txt'), llmsTxt, 'utf8');
        console.log('💾 llms.txt atualizado com as páginas principais e artigos do blog!');

        console.log('\n✨ BUILD DO BLOG CONCLUÍDO COM SUCESSO! ✨\n');
        
    } catch (err) {
        console.error('\n❌ Erro durante o processo de build do blog:', err.message);
        process.exit(1);
    }
}

// Rodar o build
build();
