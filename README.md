# Painel Web

Painel de chamadas estático para o Novo SGA. Compatível com o Novo SGA 2.3.5 pelo link público do painel e com a API legada do Novo SGA 1.x.

## Configuração com o Novo SGA 2.3

1. No módulo **Painéis** do Novo SGA, cadastre um painel e selecione a unidade e os serviços que ele deve exibir.
2. Hospede este diretório em um servidor HTTP. Por exemplo, para rodar localmente, use `python3 -m http.server 3000`.
3. Abra o Painel Web, entre em **Configuração → Conexão**, selecione **2.3 (link público)** e cole o link público do painel, como `https://sga.exemplo/painel/ID`. Salve para começar a exibir as chamadas.
4. Use a aba **Som** para testar o alerta e configurar a vocalização. O navegador pode exigir uma interação antes de liberar a reprodução.

O Painel Web consulta `/painel/ID/data` a cada três segundos. Sirva os dois aplicativos na mesma origem (mesmo protocolo, host e porta) ou configure o servidor do Novo SGA para permitir via CORS a origem do Painel Web nessa rota. Se o Painel Web for servido por HTTPS, use HTTPS também no link do Novo SGA.

Para usar o Novo SGA 1.x, selecione **1.x**, informe o endereço base do Novo SGA e escolha a unidade e os serviços.

## Dependências

O site usa os arquivos estáticos versionados em `vendor/` e pode ser servido diretamente. Para atualizar esses arquivos após uma mudança nas dependências, rode:

```sh
npm ci
npm run vendor
```

Versione também o `package-lock.json` e os arquivos gerados em `vendor/`.

## Repositório principal

O Painel Web deste fork continua na raiz. O diretório [`upstream/`](upstream/) contém o código do [novosga/panel-app](https://github.com/novosga/panel-app), com o histórico original incorporado. Essa versão Vue/Electron tem dependências e instruções próprias no [README do upstream](upstream/README.md).
