var SGA = SGA || {};

SGA.PainelWeb = {

    blink: function(elem) {
        if (!elem.css('visibility')) {
            elem.css('visibility', 'visible');
        }
        setTimeout(function() {
            var count = elem.data('bcount') || 0;
            elem.css('visibility', elem.css('visibility') === 'visible' ? 'hidden' : 'visible');
            if (count < 5) {
                elem.data('bcount', count + 1);
                SGA.PainelWeb.blink(elem);
            } else {
                elem.data('bcount', 0);
            }
        }, 200);
    },

    Alert: {

        test: function() {
            this.play($('#alert-file').val());
        },

        play: function(filename) {
            filename = filename || SGA.PainelWeb.alert;
            document.getElementById('alert').src = 'media/alert/' + filename;
            document.getElementById('alert').play().catch(() => {});
        }
    },

    Speech: {
        queue: [],

        test: function() {
            this.play(
                {
                    mensagem: 'Convencional',
                    sigla: 'A',
                    numero: 1,
                    length: 3,
                    local: 'Guichê',
                    numeroLocal: '1',
                },
                {
                    vocalizar: $('#vocalizar-status').prop('checked'),
                    zeros: $('#vocalizar-zero').prop('checked'),
                    local: $('#vocalizar-local').prop('checked'),
                    lang: $('#idioma').val()
                }
            );
        },

        play: function(senha, params) {
            var vocalizar, zeros, local, lang;
            if (params) {
                vocalizar = params.vocalizar;
                zeros = params.zeros;
                local = params.local;
                lang = params.lang;
            } else {
                vocalizar = SGA.PainelWeb.vocalizar;
                zeros = SGA.PainelWeb.vocalizarZero;
                local = SGA.PainelWeb.vocalizarLocal;
                lang = SGA.PainelWeb.lang;
            }
            if (vocalizar) {
                if (local) {
                    // numero do local
                    var num = senha.numeroLocal + '';
                    for (var i = num.length - 1; i >= 0; i--) {
                        this.queue.push({name: num.charAt(i).toLowerCase(), lang: lang});
                    }
                    // "local"
                    this.queue.push({name: "local", lang: lang});
                }
                // sigla + numero
                var text = zeros ? (senha.texto || senha.sigla + String(senha.numero).padStart(senha.length || 3, '0')) : senha.sigla + senha.numero;
                for (var i = text.length - 1; i >= 0; i--) {
                    this.queue.push({name: text.charAt(i).toLowerCase(), lang: lang});
                }
                // "senha"
                this.queue.push({name: "senha", lang: lang});
            }
            this.processQueue();
        },


        processQueue() {
            if (this.playing || !this.queue.length) return;
            const current = this.queue.pop();
            const sound = new Audio("media/voice/" + current.lang + "/" + encodeURIComponent(current.name) + ".mp3");
            const next = () => {
                if (this.playing === sound) {
                    this.playing = null;
                    this.processQueue();
                }
            };
            this.playing = sound;
            sound.addEventListener('ended', next, { once: true });
            sound.addEventListener('error', next, { once: true });
            sound.play().catch(next);
        }
    },

    Config: {

        load: function() {
            SGA.PainelWeb.alert = localStorage.getItem('alert') || 'ekiga-vm.wav';
            SGA.PainelWeb.vocalizar = localStorage.getItem('vocalizar') === '1';
            SGA.PainelWeb.vocalizarZero = localStorage.getItem('vocalizarZero') === '1';
            SGA.PainelWeb.vocalizarLocal = localStorage.getItem('vocalizarLocal') === '1';
            SGA.PainelWeb.lang = localStorage.getItem('lang') || 'pt';

            // atualizando interface
            $('#alert-file').val(SGA.PainelWeb.alert);
            $('.vocalizar').prop('disabled', !SGA.PainelWeb.vocalizar);
            $('#vocalizar-status').prop('checked', SGA.PainelWeb.vocalizar);
            $('#vocalizar-zero').prop('checked', SGA.PainelWeb.vocalizarZero);
            $('#vocalizar-local').prop('checked', SGA.PainelWeb.vocalizarLocal);
            $('#idioma').val(SGA.PainelWeb.lang);
            const saved = JSON.parse(localStorage.getItem('painel-web-source'));
            if (saved) return saved;
            const url = localStorage.getItem('url') || '';
            return {
                mode: url ? 'legacy' : 'public',
                url,
                unit: JSON.parse(localStorage.getItem('unidade'))?.id ?? null,
                services: (JSON.parse(localStorage.getItem('servicos')) || []).map(service => service.id)
            };
        },

        save: function(config) {
            // pegando da interface
            SGA.PainelWeb.alert = $('#alert-file').val();
            SGA.PainelWeb.vocalizar = $('#vocalizar-status').prop('checked');
            SGA.PainelWeb.vocalizarZero = $('#vocalizar-zero').prop('checked');
            SGA.PainelWeb.vocalizarLocal = $('#vocalizar-local').prop('checked');
            SGA.PainelWeb.lang = $('#idioma').val();
            // salvando valores
            localStorage.setItem('painel-web-source', JSON.stringify(config));
            localStorage.setItem('alert', SGA.PainelWeb.alert);
            localStorage.setItem('vocalizar', SGA.PainelWeb.vocalizar ? '1' : '0');
            localStorage.setItem('vocalizarZero', SGA.PainelWeb.vocalizarZero ? '1' : '0');
            localStorage.setItem('vocalizarLocal', SGA.PainelWeb.vocalizarLocal ? '1' : '0');
            localStorage.setItem('lang', SGA.PainelWeb.lang);
        }
    },
};

const emptyCall = {
    texto: 'A000',
    local: 'Guichê',
    numeroLocal: 0,
    mensagem: 'Atendimento',
    servico: '',
    styleClass: ''
};

async function initPanel(layoutName) {
    const layoutDir = 'layout/' + layoutName;
    const response = await fetch(layoutDir + '/index.html');
    if (!response.ok) {
        throw new Error('Não foi possível carregar o layout.');
    }
    document.getElementById('layout-style').href = layoutDir + '/style.css';

    let modal;
    let pollTimer;
    let requestRevision = 0;
    const app = Vue.createApp({
        data: () => ({
            draft: { mode: 'public', url: '', unit: null, services: [] },
            config: null,
            units: [],
            services: [],
            ultima: emptyCall,
            anteriores: [],
            history: [],
            queue: [],
            lastId: null,
            configError: '',
            connectionError: '',
            saving: false,
            editing: false
        }),
        async mounted() {
            modal = bootstrap.Modal.getOrCreateInstance('#config');
            this.config = SGA.PainelWeb.Config.load();
            $('#vocalizar-status').on('change', function() {
                $('.vocalizar').prop('disabled', !this.checked);
            });
            this.draft = { ...this.config, services: [...this.config.services] };
            document.getElementById('config').addEventListener('show.bs.modal', () => {
                this.editing = true;
                this.configError = '';
                this.draft = { ...this.config, services: [...this.config.services] };
                this.loadLegacyOptions();
            });
            document.getElementById('config').addEventListener('hidden.bs.modal', () => {
                this.editing = false;
                this.nextCall();
            });
            const menu = $('#menu');
            setTimeout(() => {
                menu.fadeTo('slow', 0);
                menu.on('mouseenter focusin', () => menu.stop().fadeTo('fast', 1));
                menu.on('mouseleave focusout', () => menu.stop().fadeTo('slow', 0));
            }, 3000);
            if (!this.config.url) {
                modal.show();
            }
            this.poll();
        },
        methods: {
            testAlert() {
                SGA.PainelWeb.Alert.test();
            },
            testSpeech() {
                SGA.PainelWeb.Speech.test();
            },
            fullscreen() {
                document.documentElement.requestFullscreen?.().catch(console.warn);
            },
            async loadLegacyOptions() {
                const revision = ++requestRevision;
                this.units = [];
                this.services = [];
                if (this.draft.mode !== 'legacy' || !this.draft.url) return;
                const draft = { ...this.draft };
                try {
                    const units = await Painel.units(draft);
                    if (revision !== requestRevision) return;
                    this.units = units;
                    if (draft.unit != null && draft.unit === this.draft.unit) {
                        await this.loadServices();
                    }
                } catch (error) {
                    if (revision === requestRevision) this.configError = error.message;
                }
            },
            changeSource() {
                this.draft.unit = null;
                this.draft.services = [];
                this.configError = '';
                this.loadLegacyOptions();
            },
            changeUnit() {
                this.draft.services = [];
                this.configError = '';
                this.loadServices();
            },
            async loadServices() {
                const revision = ++requestRevision;
                this.services = [];
                if (this.draft.unit == null) return;
                try {
                    const services = await Painel.services(this.draft);
                    if (revision === requestRevision) this.services = services;
                } catch (error) {
                    if (revision === requestRevision) this.configError = error.message;
                }
            },
            async save() {
                this.configError = '';
                const config = { ...this.draft, services: [...this.draft.services] };
                if (!config.url || (config.mode === 'legacy' && (!config.unit || !config.services.length))) {
                    this.configError = 'Preencha o endereço do painel ou selecione a unidade e os serviços do Novo SGA 1.x.';
                    return;
                }
                this.saving = true;
                try {
                    const calls = await Painel.calls(config);
                    SGA.PainelWeb.Config.save(config);
                    const changed = JSON.stringify(config) !== JSON.stringify(this.config);
                    this.config = config;
                    this.connectionError = '';
                    if (changed) {
                        this.lastId = null;
                        this.history = [];
                        this.queue = [];
                        this.ultima = emptyCall;
                        this.anteriores = [];
                    }
                    this.receive(calls);
                    modal.hide();
                } catch (error) {
                    this.configError = 'Não foi possível conectar ao Novo SGA. ' + error.message;
                } finally {
                    this.saving = false;
                }
            },
            async poll() {
                clearTimeout(pollTimer);
                const config = this.config;
                if (!this.editing && config.url &&
                    (config.mode === 'public' || (config.unit && config.services.length))) {
                    try {
                        const calls = await Painel.calls(config);
                        if (config === this.config && !this.editing) {
                            this.connectionError = '';
                            this.receive(calls);
                            this.nextCall();
                        }
                    } catch (error) {
                        if (config === this.config && !this.editing) {
                            this.connectionError = 'Falha ao consultar o Novo SGA. Tentando novamente…';
                        }
                    }
                }
                pollTimer = setTimeout(() => this.poll(), 3000);
            },
            receive(calls) {
                if (!calls.length) return;
                const first = this.lastId === null;
                const newCalls = calls.filter(call => first || call.id > this.lastId);
                if (!newCalls.length) return;
                this.lastId = newCalls.at(-1).id;
                if (first) {
                    for (const call of newCalls.slice(0, -1)) this.remember(call);
                    this.queue.push(newCalls.at(-1));
                } else {
                    for (const call of newCalls) this.queue.push(call);
                }
            },
            remember(call) {
                this.history = this.history.filter(prior => prior.texto !== call.texto);
                this.history.push(call);
                this.history = this.history.slice(-10);
            },
            nextCall() {
                if (!this.queue.length || SGA.PainelWeb.Speech.playing) return;
                const call = this.queue.shift();
                this.remember(call);
                this.anteriores = this.history.slice(0, -1).reverse().slice(0, 5);
                this.ultima = call;
                SGA.PainelWeb.Alert.play();
                SGA.PainelWeb.Speech.play(call);
                SGA.PainelWeb.blink($('.blink'));
            }
        }
    });
    app.component('panel-layout', { template: await response.text(), props: ['ultima', 'anteriores'] });
    app.mount('#app');
    await Vue.nextTick();

    const manifestResponse = await fetch(layoutDir + '/manifest.json');
    if (!manifestResponse.ok) return;
    const manifest = await manifestResponse.json();
    if (manifest.events?.onload) {
        const script = document.createElement('script');
        script.src = layoutDir + '/script.js';
        script.addEventListener('load', () => window[manifest.events.onload]?.(manifest.config || {}));
        document.head.appendChild(script);
    }
}

initPanel('gov-ce').catch(error => {
    document.getElementById('app').textContent = 'Falha ao iniciar o painel. ' + error.message;
    document.getElementById('app').removeAttribute('v-cloak');
});
