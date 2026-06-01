document.addEventListener('DOMContentLoaded', function(){
    // Objetivo:
    // Enviar um texto de um formulário para uma API do n8n e exibir o resultado o código html, css e colocar a animação no fundo da tela do site.


    
    
    // 6. Se a resposta for válida, exibir o código HTML/CSS retornado na tela:
    //    - Mostrar o HTML e CSS gerado em uma área de preview.
    //    - Inserir o CSS retornado dinamicamente na página para aplicar o background.
    // 7. Remover o indicador de carregamento após o recebimento da resposta.


    // Passos:
    // 1. No JavaScript, pegar o evento de submit do formulário para evitar o recarregamento da página.
    const form = document.querySelector('.form-group');
    // 2. Obter o valor digitado pelo usuário no campo de texto.
    const description = document.getElementById("description");
    const htmlCode = document.getElementById("html-code");
    const cssCode = document.getElementById("css-code");
    const preview = document.getElementById('preview-section');

    function setLoading(isLoading) {
        const btnText = document.getElementById('btn-text');
        if (btnText) {
            btnText.textContent = isLoading ? 'Gerando Background...' : 'Gerar Background Mágico';
            return;
        }
        // fallback
        const button = document.getElementById("generate-btn");
        if (button) button.innerHTML = isLoading ? 'Gerando Background...' : 'Gerando Background Mágico';
    }

    function applyGeneratePreview(html, css) {
        // Atualiza os blocos de código visíveis
        htmlCode.textContent = html;
        cssCode.textContent = css;

        // Garantir que a área de preview não contenha iframes ou conteúdo embutido
        if (preview) preview.innerHTML = '';

        // Remover style/bg dinâmicos anteriores
        const oldStyle = document.getElementById('dynamic-style');
        if (oldStyle) oldStyle.remove();
        const oldBg = document.getElementById('dynamic-bg');
        if (oldBg) oldBg.remove();

        // Cria um elemento fixo que receberá o HTML retornado e exibirá o background
        const bg = document.createElement('div');
        bg.id = 'dynamic-bg';
        bg.setAttribute('aria-hidden', 'true');
        bg.style.position = 'fixed';
        bg.style.inset = '0';
        bg.style.zIndex = '-1';
        bg.style.pointerEvents = 'none';
        bg.style.overflow = 'hidden';
        document.body.appendChild(bg);

        // Inserir o HTML retornado dentro do container (isolado visualmente)
        try {
            bg.innerHTML = html || '';
        } catch (e) {
            // se o HTML for inseguro, exibir como texto
            bg.textContent = html || '';
        }

        // Prefixa seletores simples para aplicar o CSS apenas dentro de #dynamic-bg
        function prefixCssSelectors(cssText, prefix) {
            if (!cssText) return '';
            const parts = cssText.split('}');
            const out = [];
            for (let part of parts) {
                part = part.trim();
                if (!part) continue;
                const idx = part.indexOf('{');
                if (idx === -1) {
                    out.push(part + '}');
                    continue;
                }
                const selector = part.slice(0, idx).trim();
                const body = part.slice(idx + 1).trim();
                if (selector.startsWith('@')) {
                    // regra @media, @keyframes etc. incluí-la sem modificação (na prática pode conter blocos internos)
                    out.push(selector + '{' + body + '}');
                    continue;
                }
                const selectors = selector.split(',').map(s => s.trim()).filter(Boolean);
                const prefixed = selectors.map(s => {
                    // mapear selectors que sejam "body" para o container
                    if (/^body(\b|$)/.test(s)) return prefix;
                    // evitar duplicar prefixo
                    if (s.startsWith(prefix)) return s;
                    return prefix + ' ' + s;
                }).join(', ');
                out.push(prefixed + ' {' + body + '}');
            }
            return out.join('\n');
        }

        const style = document.createElement('style');
        style.id = 'dynamic-style';
        style.textContent = prefixCssSelectors(css || '', '#dynamic-bg');
        document.head.appendChild(style);

        
    }

    form.addEventListener('submit', async function (event) {
        event.preventDefault();

        const descriptionValue = description.value.trim();

        if(!descriptionValue){
            return;
        }

        // 3. Exibir um indicador de carregamento enquanto a requisição está sendo processada.
        setLoading(true);

        // 4. Fazer uma requisição HTTP (POST) para a API do n8n, enviando o texto do formulário no corpo da requisição em formato JSON.
        try{
            const response = await fetch('https://mendonca011.app.n8n.cloud/webhook/5f8c9a7c-9cb2-4559-9f84-2c0b2b02de48', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ description: descriptionValue })
            });

            // Ler como texto primeiro para evitar "Unexpected end of JSON input"
            const text = await response.text();
            let data = {};
            if (text && text.trim() !== '') {
                try {
                    data = JSON.parse(text);
                } catch (err) {
                    // Resposta não é JSON válido — mostrar conteúdo cru e encerrar sem lançar erro
                    console.warn('Resposta não-JSON da API:', text);
                    htmlCode.textContent = text;
                    cssCode.textContent = '';
                    if (preview) preview.innerHTML = text;
                    // Não tentar processar mais: finaliza o handler limpamente
                    return;
                }
            }

            const html = (data && data.html) ? data.html : "Nenhum código HTML retornado";
            const css = (data && data.css) ? data.css : "Nenhum código CSS retornado";

            applyGeneratePreview(html, css);


        }catch(error){
            console.error('Erro ao gerar o background:', error);
            htmlCode.textContent = "Erro ao gerar HTML";
            cssCode.textContent = "Erro ao gerar CSS";
            preview.innerHTML = "";
        }finally{
            setLoading(false);
        }

    });

    // O botão está fora do form — garantir que clique dispare o submit
    const generateBtn = document.getElementById('generate-btn');
    if (generateBtn) {
        generateBtn.addEventListener('click', function (e) {
            e.preventDefault();
            // dispara o submit do form para reutilizar o handler
            form.dispatchEvent(new Event('submit', { cancelable: true }));
        });
    }

    //Crie uma animação de background gradiente que muda do azul claro para o azul escuro
});