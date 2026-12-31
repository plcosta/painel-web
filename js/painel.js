/**
 * Conexão com o Novo SGA e normalização das chamadas.
 * @author Rogerio Lino <rogeriolino@gmail.com>
 */
const Painel = (() => {
    function endpoint(config, route) {
        const url = new URL(config.url);
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
            throw new Error('Informe um endereço HTTP ou HTTPS válido.');
        }
        url.hash = '';
        url.search = '';
        const path = url.pathname.replace(/\/+$/, '');
        if (config.mode === 'public') {
            if (!/\/painel\/[^/]+(?:\/data)?$/.test(path)) {
                throw new Error('Informe o link público do painel, com /painel/ID.');
            }
            url.pathname = path.endsWith('/data') ? path : path + '/data';
        } else {
            url.pathname = path + '/api/' + route;
            if (route.startsWith('painel/')) {
                url.searchParams.set('servicos', config.services.join(','));
            }
        }
        return url;
    }

    async function request(config, route) {
        const response = await fetch(endpoint(config, route), {
            cache: 'no-store',
            signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) {
            throw new Error('O Novo SGA respondeu com HTTP ' + response.status + '.');
        }
        const data = await response.json();
        if (!Array.isArray(data)) {
            throw new Error('O Novo SGA retornou uma lista inválida.');
        }
        return data;
    }

    function normalize(call) {
        const sigla = call.siglaSenha ?? call.sigla;
        const numero = call.numeroSenha ?? call.numero;
        const servico = typeof call.servico === 'object' ? call.servico?.nome : call.servico;
        const expectedColors = ['vermelho', 'laranja', 'amarelo', 'verde', 'azul'];
        const color = servico?.toLowerCase();
        return {
            id: Number(call.id),
            sigla,
            numero,
            texto: call.senha ?? sigla + String(numero).padStart(call.length || 3, '0'),
            local: call.local,
            numeroLocal: call.numeroLocal,
            servico: servico ?? '',
            mensagem: call.mensagem || servico || '',
            styleClass: call.peso > 0
                ? (expectedColors.includes(color) ? 'prioridade ' + color : 'prioridade')
                : 'normal'
        };
    }

    return {
        units: config => request(config, 'unidades'),
        services: config => request(config, 'servicos/' + encodeURIComponent(config.unit)),
        async calls(config) {
            const calls = await request(config, 'painel/' + encodeURIComponent(config.unit));
            if (calls.some(call => !call || !Number.isSafeInteger(Number(call.id))
                || (call.siglaSenha ?? call.sigla) == null
                || (call.numeroSenha ?? call.numero) == null)) {
                throw new Error('O Novo SGA retornou chamadas inválidas.');
            }
            return calls.map(normalize).sort((a, b) => a.id - b.id);
        }
    };
})();
