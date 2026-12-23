# Prévia de preços de ações

## Decisão educativa assistida por dados

A análise pode priorizar um ativo para estudo e descrever um movimento a ser simulado, separando essas duas perguntas:

- **Ativo indicado para estudar:** escolha baseada no histórico, risco, fundamentos disponíveis e, quando fornecido, evidência experimental de modelos preditivos.
- **Movimento/operação:** cenário de compra, venda/proteção ou espera. Só fica pronto para paper trading quando os dados intraday, a qualidade, a cotação e o plano de risco passam pelos gates.

Cada indicação mostra confiança, evidências, riscos, invalidação e dados ausentes. A IA pode explicar os dados apresentados, mas não inventa evidências, não promete retorno e não envia ordens reais.

CLI educativa para reunir histórico de ações, calcular variação, risco e tendência e ajudar iniciantes a organizar os estudos.

## Instalação

Requer Python 3.11 ou superior.

```bash
python -m venv .venv
.venv/bin/pip install -e '.[dev]'
```

## Uso

```bash
.venv/bin/acoes PETR4.SA VALE3.SA --period 1y
.venv/bin/acoes PETR4.SA --period 6mo --format json --output analise.json
.venv/bin/acoes PETR4.SA VALE3.SA --format csv --output analise.csv
```

O terminal mostra uma tabela com último preço, variação, volatilidade, maior recuo, pontuação e classificação. A pontuação combina retorno (30%), tendência (25%), risco (25%) e consistência (20%), sempre exibindo os fatores usados.

O catálogo da aplicação também oferece Bitcoin, Ethereum e Solana, além de pares como EUR/USD, GBP/USD e USD/JPY. Eles podem ser selecionados nos fluxos de análise, intraday e paper trading educativo; integração com corretora e envio de ordens continuam fora deste escopo. Para cripto, a leitura horária usa Binance Spot em modo somente leitura, com fallback para a fonte de mercado existente.

Cada resultado também informa a fonte, a data mais recente, o número de observações e a
cobertura de volume. Históricos curtos e ausência de volume geram alertas de qualidade;
esses alertas reduzem a confiança da interpretação, mas não alteram artificialmente o
score.

Para quem não quer lidar com TXT, CSV ou JSON, use o assistente guiado:

```bash
./.venv/bin/acoes --assistente
```

Ele solicita os ativos, aceita códigos como `PETR4` e `VALE3`, acrescenta automaticamente
o sufixo brasileiro usado pelo provedor e pergunta o período e se deve montar o ranking.
Com `--asset-catalog assets.csv`, também reconhece nomes e apelidos cadastrados, como
`Petrobras` e `Vale`. As cotações e indicadores são recuperados automaticamente.
Alguns atalhos comuns também são resolvidos (`Petrobras` → `PETR4.SA`, `Vale` →
`VALE3.SA`, `Microsoft` → `MSFT`, `Meta` → `META`, `Nubank` → `NU`). Entradas que não
parecem tickers negociáveis, como `PICPAY.SA`, são ignoradas com aviso em vez de virar
automaticamente uma ação brasileira inexistente.

Se um símbolo ainda não for encontrado, o provedor tenta localizar uma correspondência
de ação no Yahoo Finance antes de desistir. Quando isso acontece, a fonte registra o
símbolo localizado; se não houver correspondência, o erro informa que o símbolo não foi
localizado.

Essa mesma normalização vale para a forma direta, por exemplo:

```bash
./.venv/bin/acoes PETROBRAS.SA VALE.SA MICROSOFT.SA META.SA NUBANK.SA
```

Entradas não reconhecidas são avisadas e ignoradas antes da consulta.

O mesmo assistente oferece a opção de acompanhar uma carteira sem CSV:

```bash
./.venv/bin/acoes --assistente --format json --output carteira.json
```

Informe cada ativo, quantidade e preço médio; use a entrada vazia para terminar. Valores
como `32,50` são aceitos. O preço atual é recuperado automaticamente e o sistema calcula
valor, retorno e concentração, mantendo alertas quando algum ativo não possui cotação.

Os componentes usam uma escala de 0 a 100: retorno começa em 50 e varia 2,5 pontos por ponto percentual de retorno; tendência começa em 50 e varia 4 pontos por ponto percentual entre as médias; risco parte de 100 e reduz 2 pontos por ponto percentual de volatilidade e 0,5 por ponto de drawdown; consistência é a proporção de dias positivos. Todos são limitados entre 0 e 100. A classificação é `favorável` a partir de 65, `neutro` entre 45 e 64,99 e `atenção` abaixo de 45. São necessários pelo menos três preços.

Quando uma métrica não pode ser calculada por falta de janela histórica, ela aparece como `n/d` e os pesos das métricas disponíveis são normalizados; a interface mostra esses pesos efetivos.

Para consultar fundamentos automaticamente, sem misturá-los ao score técnico:

```bash
./.venv/bin/acoes PETR4.SA VALE3.SA \
  --fundamentals \
  --format json \
  --output analise-com-fundamentos.json
```

O relatório pode trazer valor de mercado, P/L, P/VP, dividend yield e dívida/patrimônio,
além de avisos quando a fonte não informa algum campo. Esses dados são contexto para
estudo; não formam uma recomendação automática e não alteram o score histórico.

Eles também podem filtrar um ranking, desde que `--fundamentals` seja usado junto:

```bash
./.venv/bin/acoes PETR4.SA VALE3.SA ITUB4.SA \
  --ranking \
  --fundamentals \
  --max-pe 15 \
  --max-pb 3 \
  --min-dividend-yield 3
```

Ativos sem o fundamento necessário ficam fora desse filtro, em vez de receberem um valor
estimado.

Para visualizar as duas dimensões lado a lado, use:

```bash
./.venv/bin/acoes PETR4.SA VALE3.SA \
  --fundamentals \
  --combined-view \
  --format json \
  --output visao-comparativa.json
```

Essa visão mostra score técnico, retorno, volatilidade e fundamentos na mesma entrada,
mas preserva os blocos separados e não cria uma recomendação automática.
Quando usada junto com `--news-config`, ela também mostra o contexto líquido e a contagem
de sinais positivos e negativos por ativo.

Os tickers seguem o formato do Yahoo Finance; para ações brasileiras normalmente use o sufixo `.SA`. O aplicativo usa preços ajustados na coleta.

## Como interpretar

`favorável`, `neutro` e `atenção` são classificações históricas do período escolhido, não recomendações de compra ou venda. A ferramenta não conhece seu perfil, objetivos, patrimônio, prazo ou tolerância a perdas. Use os resultados como ponto de partida para estudar a empresa, o setor, os fundamentos, a liquidez e os riscos.

## Machine learning

O projeto separa a linha de base explicável da futura experimentação com modelos de machine learning. A pasta `src/acoes/ml` prepara atributos sem usar informação futura; uma rede neural só deve ser adicionada depois de validação temporal, comparação com modelos simples e backtest com custos.

O backtest pode ser usado offline a partir de históricos já carregados:

```python
from acoes.ml.backtest import build_dataset, evaluate_predictions

dataset = build_dataset({"PETR4.SA": [30, 31, 30.5, 32, 33, 32.5, 34]})
resultado = evaluate_predictions(
    actual_returns=[0.02, -0.01, 0.03],
    predicted_returns=[0.01, -0.02, 0.01],
)
print(resultado.cumulative_return_pct)
```

Ele usa uma estratégia long-only: previsão positiva mantém posição, previsão não positiva fica em caixa, e cada mudança de posição paga o custo configurado.

Antes de testar uma rede neural, o pacote oferece duas referências simples: `momentum_predictions`, que usa o momentum recente, e `mean_return_predictions`, que repete a média dos retornos de treino. `compare_models` permite avaliar ambos com o mesmo backtest; qualquer modelo mais complexo precisa superar essas referências fora da amostra.

Para salvar um conjunto histórico e reutilizá-lo offline:

```python
from acoes.market_data import YahooFinanceProvider
from acoes.ml.dataset import collect_historical_dataset, save_dataset

dataset = collect_historical_dataset(
    ["PETR4.SA", "VALE3.SA"], "5y", YahooFinanceProvider()
)
save_dataset(dataset, "historico-5y.json")
```

O arquivo registra o período, a fonte, os preços disponíveis e eventuais falhas por ticker. Ele pode ser carregado com `load_dataset` para experimentos sem novas chamadas de rede.

O mesmo fluxo pode ser executado pela CLI:

```bash
./.venv/bin/acoes --collect PETR4.SA VALE3.SA --period 5y --output historico-5y.json
./.venv/bin/acoes --experiment historico-5y.json --min-train-size 60 --test-size 5
```

Para trabalhar com um universo maior, forneça uma lista local em TXT, CSV ou JSON:

```bash
./.venv/bin/acoes --collect --universe tickers.csv --period 5y --output historico-mercado.json
```

O arquivo deve vir de uma fonte autorizada. O programa normaliza maiúsculas, remove duplicados e registra falhas por ativo; ele não faz scraping automático de páginas públicas.

O mesmo universo pode alimentar diretamente o ranking educativo, sem informar os tickers
na linha de comando:

```bash
./.venv/bin/acoes \
  --universe tickers.csv \
  --ranking \
  --ranking-limit 20 \
  --format json \
  --output ranking-do-universo.json
```

Nesse modo, o histórico é consultado para cada ticker, as falhas ficam registradas em
`analysis.errors` e apenas os ativos analisados entram no ranking.

Para guardar o ranking e comparar execuções futuras, use SQLite:

```bash
./.venv/bin/acoes \
  --universe tickers.csv \
  --ranking \
  --database mercado.db \
  --format json \
  --output ranking.json
```

O JSON recebe `ranking.snapshot_id`. O snapshot completo pode ser recuperado com
`SQLiteStore.load_ranking_report(snapshot_id)` e os mais recentes podem ser listados com
`SQLiteStore.list_ranking_snapshots()`.

Para comparar o ranking atual com um snapshot anterior:

```bash
./.venv/bin/acoes \
  --universe tickers.csv \
  --ranking \
  --database mercado.db \
  --previous-ranking-snapshot-id 1 \
  --format json \
  --output ranking-comparado.json
```

O resultado acrescenta `ranking_comparison`, identificando ativos que entraram, saíram,
subiram, caíram ou permaneceram estáveis. Essa mudança é informativa e não representa
uma ordem de compra ou venda.

Formato do catálogo de ativos:

```csv
ticker,name,sector,aliases
PETR4.SA,Petrobras,Petróleo e Gás,Petrobras|Petr4
VALE3.SA,Vale,Mineração,Vale
```

O catálogo pode ser exportado de uma fonte oficial ou licenciada e carregado com `acoes.assets.load_asset_catalog`. Os aliases e setores serão usados futuramente para relacionar notícias macroeconômicas e setoriais aos ativos afetados.

O módulo `acoes.profile` possui uma entrevista educativa considerando horizonte, liquidez, experiência, tolerância a perdas, reserva de emergência e dívidas. O resultado indica uma faixa de perfil e compatibilidade geral com renda variável, mas não substitui o suitability da corretora nem garante proteção contra perdas.

Para responder à entrevista pela CLI:

```bash
./.venv/bin/acoes --profile
./.venv/bin/acoes --profile --format json --output perfil.json
```

Para gerar uma lista educativa dentro de um universo analisado:

```bash
./.venv/bin/acoes PETR4.SA VALE3.SA ITUB4.SA \
  --profile-file perfil.json \
  --shortlist 3 \
  --format json \
  --output analise-com-perfil.json
```

A lista é filtrada por volatilidade e drawdown conforme o perfil salvo, mas não é uma recomendação personalizada nem uma garantia de proteção contra perdas.

Para ordenar o universo analisado em um ranking educativo:

```bash
./.venv/bin/acoes PETR4.SA VALE3.SA ITUB4.SA \
  --ranking \
  --asset-catalog assets.csv \
  --sector "Petróleo e Gás" \
  --max-volatility 40 \
  --min-liquidity 1000000 \
  --ranking-limit 10 \
  --format json \
  --output ranking.json
```

O ranking ordena pelo score histórico já explicado na análise e pode usar os limites do
perfil com `--profile-file perfil.json`. Ele só representa o universo, período e filtros
informados; não declara a “melhor ação” do mercado. Quando o provedor retorna volume,
`--min-liquidity` filtra pelo valor financeiro médio negociado por sessão (`preço × volume`).
Históricos sem volume ficam como `n/d` e não passam por esse filtro.

Para monitorar uma carteira existente:

```csv
ticker,quantity,average_price
PETR4.SA,100,32.50
VALE3.SA,50,68.00
```

Salve como `carteira.csv` e execute:

```bash
./.venv/bin/acoes \
  --portfolio-file carteira.csv \
  --format json \
  --output acompanhamento.json
```

O relatório mostra valor atual, retorno sobre o preço médio, alocação e concentração. Ele não decide nem executa compras ou vendas.

Carteira e notícias podem ser acompanhadas juntas:

```bash
./.venv/bin/acoes \
  --portfolio-file carteira.csv \
  --news-config noticias.json \
  --format json \
  --output acompanhamento-completo.json
```

O resultado mantém `analysis`, `portfolio` e `news` como seções separadas e acrescenta
`portfolio_review` quando existe uma carteira. Essa seção aponta, para revisão humana,
concentração acima do limite configurado, volatilidade histórica alta, score na faixa de
atenção e contexto líquido negativo nas notícias. São pontos de estudo, não ordens de
compra/venda nem promessa de evitar perdas.

Na coleta de notícias, o catálogo pode complementar ou substituir aliases manuais:

```bash
./.venv/bin/acoes \
  --news-config noticias.json \
  --asset-catalog assets.csv \
  --format json \
  --output noticias-com-setores.json
```

Aliases do catálogo e do `ticker_map` são combinados; o catálogo fornece ticker, nome e setor, enquanto o arquivo de notícias pode acrescentar apelidos específicos.

Também existe uma camada inicial para feeds RSS/Atom em `acoes.news`. Ela preserva título, link, data, resumo e fonte, remove duplicados e oferece uma classificação heurística de impacto (`positivo`, `negativo` ou `incerto`) associada a aliases de tickers. Essa classificação é apenas um alerta de contexto; feeds devem ser públicos, respeitar seus termos de uso e ser auditados pela fonte original.

O relatório também agrega o contexto por ativo: contagem de sinais positivos, negativos e incertos, contexto líquido e links das manchetes relacionadas. Contexto líquido é apenas uma síntese das notícias coletadas; não é previsão de retorno.

Formato de configuração:

```json
{
  "feeds": {
    "https://exemplo.gov.br/rss": "Fonte oficial"
  },
  "ticker_map": {
    "PETR4.SA": ["petrobras", "petr4"]
  }
}
```

Execução:

```bash
./.venv/bin/acoes --news-config noticias.json --format json --output noticias-processadas.json
```

Para combinar análise histórica e contexto de notícias no mesmo relatório:

```bash
./.venv/bin/acoes PETR4.SA VALE3.SA \
  --news-config noticias.json \
  --format json \
  --output analise-completa.json
```

O JSON mantém as seções `analysis` e `news` separadas. O score histórico não é alterado pela classificação das manchetes.

Para comparar com um relatório anterior e detectar mudança de cenário:

```bash
./.venv/bin/acoes \
  --news-config noticias.json \
  --previous-news noticias-anteriores.json \
  --format json \
  --output noticias-atualizadas.json
```

Os alertas indicam transições como `positivo → negativo`, com severidade, mas não são ordens de compra ou venda.

## Persistência SQLite

Os datasets também podem ser persistidos em SQLite por meio de `acoes.storage.SQLiteStore`. Cada coleta gera um snapshot separado, preservando período, fonte, séries, falhas e data de criação. JSON continua sendo útil para intercâmbio e exportação.

```python
from acoes.storage import SQLiteStore
from acoes.ml.dataset import load_dataset

store = SQLiteStore("mercado.db")
dataset_id = store.save_dataset(load_dataset("historico-5y.json"))
dataset = store.load_dataset(dataset_id)
```

Fluxo recomendado pela CLI:

```bash
./.venv/bin/acoes --collect PETR4.SA VALE3.SA --period 5y --database mercado.db
./.venv/bin/acoes --database mercado.db --dataset-id 1 --min-train-size 60 --test-size 5
```

Snapshots de notícias também podem ser persistidos com `SQLiteStore.save_news_report` e recuperados com `load_news_report`, permitindo comparar alertas entre execuções sem depender de arquivos soltos.

Na CLI, salve o snapshot atual e compare com um snapshot anterior:

```bash
./.venv/bin/acoes \
  --news-config noticias.json \
  --database mercado.db \
  --previous-news-snapshot-id 1 \
  --format json \
  --output alertas.json
```

O JSON informa o `snapshot_id` criado para a execução atual e os alertas detectados.

Para monitorar usando automaticamente o snapshot mais recente:

```bash
./.venv/bin/acoes \
  --news-config noticias.json \
  --database mercado.db \
  --monitor-news \
  --format json \
  --output monitoramento.json
```

Esse comando executa uma coleta por vez. Um cron, systemd timer ou outro agendador pode chamá-lo periodicamente.

A validação walk-forward separa passado e futuro em janelas crescentes: cada modelo recebe somente retornos anteriores para prever o próximo bloco. Esse resultado fora da amostra é o que deve ser usado para comparar baselines e, futuramente, uma rede neural; resultados calculados no mesmo período usado para ajustar o modelo não são evidência suficiente.

A rede neural experimental está disponível em `acoes.ml.neural.NeuralNetworkRegressor`. Ela usa uma única camada oculta, seed configurável e normalização das características. Seu uso é restrito a experimentos: ela não é chamada pela CLI, não cria recomendações e só deve ser considerada após validação walk-forward contra os baselines.

Para validar um modelo de características no tempo, use `validate_feature_models`: ele treina novamente o modelo a cada janela, prevê apenas o bloco seguinte e agrega as previsões no backtest. A comparação correta é entre esse resultado fora da amostra e os baselines, não entre o modelo e os próprios dados de treino.

O executor `run_experiment` roda, separadamente para cada ativo, os modelos `mean`, `momentum` e `neural` no mesmo protocolo. Séries curtas são marcadas como amostra insuficiente, e resultados de empresas diferentes não são misturados no mesmo histórico temporal.

Também é possível executar o experimento pela CLI:

```bash
./.venv/bin/acoes --experiment historico-5y.json --min-train-size 60 --test-size 5
./.venv/bin/acoes --experiment historico-5y.json --min-train-size 60 --test-size 5 --format json --output experimento.json
```

## Desenvolvimento

```bash
.venv/bin/pytest -q
```

## Interface web/PWA

O MVP web fica em `web/` e usa React + TypeScript + Vite. A API usa FastAPI e reaproveita
o mesmo núcleo Python da CLI:

```bash
./.venv/bin/python -m pip install -e '.[web]'
./.venv/bin/acoes-api
```

Em outro terminal:

```bash
cd web
npm install
npm run dev
```

Abra `http://localhost:5173`. A tela é responsiva e já pode ser instalada como PWA; a
autenticação usa cookie de sessão HTTP-only e a carteira autenticada é persistida no SQLite.
Para desenvolvimento HTTPS, veja [docs/local-https.md](docs/local-https.md); com `mkcert`, o
Vite também atende `https://localhost:5173` e `https://saulocastro.ddns.net:5173`.
Para recuperação real por e-mail, configure `ACOES_SMTP_HOST`, `ACOES_SMTP_PORT`,
`ACOES_SMTP_USER`, `ACOES_SMTP_PASSWORD`, `ACOES_SMTP_FROM` e, opcionalmente,
`ACOES_SMTP_SECURITY` (`ssl` para 465 ou `starttls` para 587) e `ACOES_APP_URL`. Para Gmail,
prefira `ACOES_SMTP_PORT=587` com `ACOES_SMTP_SECURITY=starttls` e uma senha de aplicativo.
Sem SMTP configurado, a interface continua disponível, mas nenhum e-mail
de recuperação será enviado.

Para alertas educativos por WhatsApp usando uma ponte Baileys, configure no `.env` do
backend:

```env
ACOES_WHATSAPP_PROVIDER=baileys
ACOES_WHATSAPP_SEND_URL=https://sua-ponte.example/send-message
ACOES_WHATSAPP_API_KEY=chave-da-ponte
```

`ACOES_WHATSAPP_BASE_URL` é opcional quando `ACOES_WHATSAPP_SEND_URL` está definido. A
ponte deve aceitar `POST` JSON com `to` e `text`, além de `Authorization: Bearer` ou
`apikey`. Reinicie o processo `acoes-api` depois de alterar o `.env`; ordens reais
continuam bloqueadas.

O cadastro exige senha com pelo menos 10 caracteres. O pedido de recuperação usa resposta
genérica para não revelar se um e-mail existe; o token expira em uma hora, só pode ser usado
uma vez e a troca de senha encerra as sessões abertas.

O login Google é opcional. No Google Cloud Console, crie um cliente OAuth 2.0 para aplicação
web e cadastre como URI de redirecionamento `http://localhost:5173/api/auth/google/callback`.
Depois configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e, se necessário,
`GOOGLE_REDIRECT_URI`; o callback usa `ACOES_APP_URL` como base quando a URI não for informada.
O sistema exige e-mail verificado pelo Google, reutiliza uma conta existente pelo e-mail e
mantém a sessão em cookie HTTP-only. Sem essas variáveis, o login tradicional continua funcionando.

Mantenha os dois processos ativos: o Vite serve a interface e o `acoes-api` responde às
consultas. Se a API estiver desligada, a tela exibirá uma mensagem de conexão em vez de
tentar interpretar uma resposta vazia como JSON.

### Explicação opcional com OpenAI

A interface pode solicitar uma explicação educativa por ativo usando os dados técnicos,
fundamentalistas e o contexto de notícias já calculados pelo app. A chamada é feita
somente quando o usuário clica em **Explicar com IA**; a chave nunca vai para o navegador.

Instale a dependência opcional e configure a chave apenas no `.env` do backend:

```bash
# Se o ambiente tiver pip:
./.venv/bin/python -m pip install -e '.[web,ai]'
# Ambientes criados com uv (como este projeto):
uv pip install --python .venv/bin/python -e '.[web,ai]'
OPENAI_API_KEY=sua-chave-aqui
# opcional: OPENAI_MODEL=gpt-5-mini
# opcional: ACOES_AI_CACHE_SECONDS=900
# opcional: ACOES_AI_RATE_LIMIT=5
# opcional: ACOES_ASSET_CATALOG=assets.csv
```

Reinicie o `acoes-api` depois de alterar o `.env`. Sem a chave, a análise normal continua
funcionando e o botão informa que o recurso de IA está desabilitado. A resposta é um tutor
para estudo: não inventa dados, não substitui os cálculos locais e não é recomendação
financeira personalizada.

### Preparação para a Smart Trader Client da Clear

Para preencher as credenciais do simulador sem exibir segredos no terminal, execute o assistente local:

```bash
./scripts/configure-clear-wizard.sh
```

Ele grava apenas no `.env`, força `CLEAR_ALLOW_LIVE_ORDERS=0`, configura a watchlist e pode executar o diagnóstico sanitizado em `logs/broker-status.json`.

O backend possui uma fronteira de integração em `src/acoes/clear_gateway.py` e o diagnóstico
fica disponível em `GET /api/broker/clear/status`. A primeira etapa é exclusivamente para o
ambiente simulado; nenhuma ordem real é enviada. Configure as credenciais somente no backend:

```bash
CLEAR_API_ENABLED=1
CLEAR_API_ENV=simulator
CLEAR_API_KEY=chave-do-simulador
CLEAR_API_SECRET=segredo-do-simulador
CLEAR_RSA_PRIVATE_KEY_PATH=/caminho/fora-do-repositorio/clear-private.pem
CLEAR_ALLOW_LIVE_ORDERS=0
CLEAR_ALLOW_SIMULATOR_ORDERS=0
# URLs oficiais e headers já possuem defaults seguros para o simulador.
# Sobrescreva somente se a Clear fornecer um endpoint diferente.
# CLEAR_AUTH_URL=https://api-parceiros.xpi.com.br/variableincome-openapi-auth/v1/auth
# CLEAR_SIMULATOR_REST_URL=https://variableincome-openapi-simulator.xpi.com.br/api
# CLEAR_SIMULATOR_WEBSOCKET_URL=wss://variableincome-openapi-simulator.xpi.com.br:443/ws
# CLEAR_INTRADAY_PATH=/v1/marketdata/candles
# CLEAR_SUBSCRIPTION_KEY=chave-do-header-rest
# CLEAR_USER_AGENT=Smart-Trader-API Devs-Clear
# adaptador explícito, somente leitura, fornecido pelo ambiente de integração
# formato: modulo_python:funcao_de_fabrica
# CLEAR_CLIENT_FACTORY=meu_adaptador_clear:create_client
```

O diagnóstico verifica os módulos `smart_trader_client` ou `clear_api` da biblioteca documentada
e também o módulo informado em `CLEAR_CLIENT_FACTORY`. A distribuição `smart-trader-client` não foi encontrada no índice
público do PyPI, então pode ser uma biblioteca privada, um arquivo fornecido no portal ou um
pacote instalado a partir de uma fonte da Clear. O projeto não instala esse nome automaticamente.
Depois de confirmar o pacote oficial na documentação ou no portal, a dependência deve ser
instalada apenas dentro da `.venv`. O gateway aceita uma fábrica explicitamente configurada em
`CLEAR_CLIENT_FACTORY`; ela recebe `api_key`, `api_secret`, `rsa_private_key_path`,
`environment`, URLs e headers oficiais, e deve devolver um cliente com métodos de leitura
`quote`, `account` e `custody`. Para habilitar a leitura intraday pelo Clear, o mesmo cliente
também deve expor um método de candles chamado `intraday`, `candles`, `historical_candles`
ou `marketdata_candles`, aceitando o ticker e o intervalo. O adaptador normaliza as colunas
OHLCV e o aplicativo usa esses candles antes de tentar o Yahoo Finance. O gateway não adivinha
URLs nem caminhos específicos dos recursos.

O cliente REST interno já implementa `candles()` usando `CLEAR_INTRADAY_PATH`, cujo padrão é
`/v1/marketdata/candles`. Se a documentação da conta Clear indicar outro caminho ou nomes de
parâmetros, ajuste essa variável no `.env`; a leitura continua somente leitura.

### Binance Spot Testnet

O adaptador de execução da Binance envia ordens exclusivamente para a Spot Testnet em
`https://testnet.binance.vision`. Ele não usa nem aceita a URL de produção. Para ativá-lo,
crie chaves próprias na Testnet e configure no `.env` do backend:

```dotenv
BINANCE_TESTNET_ENABLED=1
BINANCE_TESTNET_API_KEY=chave-da-testnet
BINANCE_TESTNET_API_SECRET=segredo-da-testnet
BINANCE_TESTNET_MAX_ORDER_NOTIONAL=100
```

O limite é aplicado ao valor estimado da ordem na moeda de cotação do par, usando o preço
público mais recente; o padrão é 100. A API autenticada disponibiliza status e saldo em
`GET /api/broker/binance/testnet/status` e `/api/broker/binance/testnet/account`, envio de
ordem a mercado em `POST /api/broker/binance/testnet/orders` e cancelamento em
`DELETE /api/broker/binance/testnet/orders`. O envio exige `confirmation: "CONFIRMAR TESTNET"`.
Todas as rotas exigem sessão autenticada. A integração permanece desligada por padrão;
depois de alterar o `.env`, reinicie o backend para carregar as configurações. Isso não
conecta as entradas simuladas do monitor à execução automática.

### Binance Spot produção (liberação manual)

A integração de produção é separada da Testnet, usa somente a URL `https://api.binance.com`
e permanece bloqueada sem as duas flags explícitas. Configure uma chave Spot HMAC e um teto
por ordem no `.env` do backend; não use credenciais da Binance Web3 nem as chaves da Testnet:

```dotenv
BINANCE_SPOT_LIVE_ENABLED=0
BINANCE_SPOT_LIVE_RELEASE=0
BINANCE_SPOT_LIVE_API_KEY=
BINANCE_SPOT_LIVE_API_SECRET=
BINANCE_SPOT_LIVE_ALLOWED_USER_EMAIL=
BINANCE_SPOT_LIVE_MAX_ORDER_NOTIONAL=0
BINANCE_SPOT_LIVE_MAX_SLIPPAGE_BPS=0
```

O endpoint exige sessão autenticada correspondente ao e-mail permitido e a confirmação
`CONFIRMAR ORDEM REAL` em cada envio. Envia ordens limitadas IOC: o preço limite respeita o
slippage máximo configurado em basis points e, se não houver execução imediata dentro dele, a
ordem expira ou é parcialmente preenchida. Antes do envio, confere saldo livre, notional,
precisão, filtros de preço e quantidade do par. `BINANCE_SPOT_LIVE_MAX_SLIPPAGE_BPS` deve ficar
entre 1 e 1000; o teto por ordem limita o notional calculado no preço limite enviado. Em vendas,
uma execução a preço melhor pode gerar um valor recebido maior que esse notional estimado.
Ordens automáticas e saques não são disponibilizados. Mantenha as flags zeradas até revisar
o painel e autorizar explicitamente a ativação; as variáveis da Testnet não liberam produção.
As ordens são salvas separadamente do paper, reconciliadas pelo `clientOrderId` e usadas para
calcular posições e P/L apenas das execuções originadas neste app; negociações externas não
entram nesse cálculo e taxas cobradas em um terceiro ativo aparecem separadas do P/L.

Quando o monitor automático identifica uma oportunidade em um par Binance Spot e a produção
está pronta, o app pode preparar uma proposta limitada pelo saldo livre, teto por ordem e limite
diário do perfil. Com WhatsApp configurado, envia um link de revisão que expira em 10 minutos.
Abrir o link não envia ordem: é preciso entrar na conta permitida e tocar em “Confirmar e
executar”. Há no máximo uma proposta pendente por usuário; sinais de ativos que não são pares
Spot da Binance não geram propostas reais. Para a conta autorizada, o monitor automático filtra
pares pela carteira Spot: exige saldo livre suficiente na moeda de cotação para alertas de compra
e na moeda-base para alertas de venda. Se a consulta de saldo falhar, não gera alertas dessa conta.
O scanner não executa ordens automaticamente.

Isso explica a diferença entre o home broker mostrar preço em tempo real e o aplicativo bloquear
a análise: uma cotação `last` é apenas um ponto; a análise precisa de pelo menos 20 candles
OHLCV históricos. Se o cliente Clear fornecer somente cotação/streaming, o aplicativo mantém o
fallback para o Yahoo e continua bloqueando a leitura quando ele não retornar candles suficientes;
ele não fabrica candles a partir do preço atual.
O adaptador de ordens Clear continua somente leitura. O envio real descrito acima está disponível
somente para Binance Spot e exige a confirmação explícita da proposta no app.
O endpoint `GET /api/broker/clear/health` executa, quando o adaptador disponibiliza `health()` ou
`check_health()`, uma verificação somente leitura de conectividade/autenticação. Se o adaptador não
oferecer esse método, o resultado é `not_supported`; isso não habilita ordens e não expõe detalhes
do provedor.
O endpoint `GET /api/broker/clear/orders` consulta a lista intraday de ordens da sessão em modo
somente leitura. O limite documentado de uma requisição por segundo deve ser respeitado pelo
adaptador Clear; o sistema não cria, altera, cancela nem envia ordens por essa rota.
As cotações de leitura exibem também uma classificação de frescor: fresca até 15 segundos,
atrasada até 5 minutos e obsoleta depois disso. Uma cotação obsoleta é sinalizada no Cockpit
e não deve ser usada para uma decisão intraday.
O contrato de mercado também aceita `session_status`; se a fonte não informar a sessão, o
Cockpit mostra isso explicitamente e não tenta deduzir que o mercado está aberto.

### Monitor automático de oportunidades paper

O monitor automático permanece desligado por padrão. Quando ativo, registra as entradas simuladas
em paper trading; para pares Binance Spot, também pode enviar uma proposta de ordem real pelo
WhatsApp quando a integração de produção estiver pronta. A ordem real só é enviada após sua
confirmação no app:

```env
ACOES_AUTO_PAPER_ENABLED=1
ACOES_AUTO_PAPER_UNIVERSE=dynamic
ACOES_AUTO_PAPER_TICKERS=PETR4.SA,VALE3.SA,ITUB4.SA,BTCUSDT,ETHUSDT,LTCBRL
ACOES_AUTO_PAPER_BATCH_SIZE=50
ACOES_AUTO_PAPER_UNIVERSE_TTL=300
ACOES_AUTO_PAPER_MIN_STOCK_VALUE=5000000
ACOES_AUTO_PAPER_MIN_CRYPTO_VOLUME=5000000
ACOES_AUTO_PAPER_MAX_TRADES=3
ACOES_AUTO_PAPER_QUANTITY=1
ACOES_AUTO_PAPER_ALLOCATION_PCT=25
```

O ciclo verifica o universo a cada 15 segundos, usa Clear/Binance como fontes de leitura,
registra a entrada simulada e avisa por e-mail/WhatsApp quando os canais estão habilitados.
Nenhuma ordem real é enviada; o encerramento na corretora continua sendo uma decisão manual.

No Estudo intraday, `WIN=F` e `WDO=F` representam contratos futuros. Como o COTAHIST
local é diário e o Yahoo pode não disponibilizar candles do contrato contínuo, o sistema
tenta usar `^BVSP` ou `BRL=X` como proxy de contexto quando o contrato não responde. O
resultado é identificado no aviso da tela, não representa a cotação executável do contrato
e não habilita plano automático de risco.

O experimento ML da aba Ranking geral também agrupa ativos por setor quando
`ACOES_ASSET_CATALOG` aponta para um catálogo CSV/JSON com a coluna `sector`. Sem esse
catálogo, o sistema não inventa setores e mantém a validação por ativo e por janelas de
histórico.

Para evitar chamadas repetidas, a API reutiliza a mesma explicação por alguns minutos e
limita chamadas sem cache por origem. O cache é local ao processo; em produção, prefira
um limite adicional no proxy ou gateway.

A análise aceita períodos curtos (`1d`, `5d`, `1mo`, `3mo`) e longos (`6mo`, `1y`, `5y`).
Períodos curtos podem ter poucas observações e não devem ser tratados como evidência de
qualidade estrutural do ativo.

O estudo intraday aceita também `WIN=F` (mini-índice) e `WDO=F` (minidólar), além dos
aliases “mini-índice” e “minidólar”. A fonte intraday precisa fornecer candles para esses
contratos. Como margem, vencimento e custos variam por corretora e contrato, o plano de
risco automático fica desativado para futuros; a tela mantém os indicadores e deixa o
usuário conferir a especificação vigente na B3 e na corretora.

### Atualização intraday sem custo

O gráfico intraday oferece atualização automática por polling, com intervalos de 5, 15,
30 segundos ou 1 minuto, além do botão **Atualizar agora**. A preferência fica salva no
navegador e as consultas não são sobrepostas enquanto a anterior está em andamento. Esse
modo é apenas uma aproximação de tempo real: o Yahoo Finance pode atrasar, limitar ou
agrupar candles, e o dataset B3 local não fornece negócios intraday. Para cotação realmente
instantânea, seria necessário conectar um feed WebSocket autorizado de uma corretora ou
provedor de dados; o aplicativo não envia ordens nesse modo gratuito.

### Diário e desempenho do trader

A aba **Diário** transforma as operações do paper trading em um acompanhamento gerencial.
Ela permite filtrar por período, ativo e estratégia, mostrando resultado líquido, taxa de
acerto, operações fechadas, ganho e perda médios, fator de lucro, drawdown máximo, sequência
atual, curva do patrimônio e distribuição entre ganhos e perdas. Também permite salvar por
conta uma meta de resultado, limite de perda diária, capital de referência e máximo de
operações por dia.

O resumo exibido no Estudo intraday é apenas uma visão rápida. P/L realizado e exposição
aberta ficam separados: uma posição ainda aberta não é tratada como ganho ou perda fechada.
Sem operações fechadas, as métricas aparecem como `n/d`; isso evita que ausência de dados
seja confundida com desempenho zero. O Diário é histórico e educativo, não é recomendação
financeira nem previsão de resultado futuro.

Antes de registrar uma operação pelo endpoint `POST /api/paper/orders`, o cliente precisa
enviar `market_context` com `data_state: "ready"`, `quality: "usable"`,
`executable_quote: true` e pelo menos um candle. Esse contrato também é validado no backend,
para que uma chamada direta não contorne o checklist do Cockpit ou do Estudo intraday.
Contexto ausente, histórico insuficiente ou cotação apenas educativa são recusados. A rota
de importação histórica é separada e continua aceitando registros antigos para o Diário.

O endpoint `GET /api/trader/diary` também retorna `plan_adherence` no mesmo recorte dos
filtros aplicados. Esse bloco resume quantas operações seguiram o plano, quantas desviaram
da entrada ou da saída planejada, quantas ultrapassaram a perda máxima e quantas ficaram
incompletas. É uma métrica de revisão de processo: não gera recomendação nem envia ordens.

Dentro do Diário, **Aprendizado por operação** é uma seção recolhível para registrar o
motivo da entrada e da saída, setup, disciplina de 1 a 5, observações e tags. O resumo
agrupa as anotações por setup e disciplina para facilitar a revisão do processo. Esses
agrupamentos mostram apenas correlação histórica: não provam causalidade e não alteram
nenhuma métrica financeira. As anotações são privadas da conta e operações antigas sem
anotação continuam válidas.

O Diário também permite exportar o recorte atual em **CSV**, para uso em planilhas, ou em
**JSON**, para backup completo com métricas, metas, exposição, operações e anotações.

Na aba **Minha carteira**, é possível alternar entre uma posição pronta e o modo
**Movimentações**. Nesse modo, registre compras e vendas; compras calculam o preço médio
ponderado e vendas reduzem a quantidade mantendo o preço médio remanescente. O sistema
recusa vendas acima da quantidade disponível. Se o backend já estava aberto antes dessa
funcionalidade, reinicie `./.venv/bin/acoes-api` para carregar a rota nova.

O campo de ativos consulta `GET /api/assets` e oferece autocomplete para as opções
conhecidas, como Petrobras, Vale, Itaú, Microsoft, Meta e Nubank. Quando existe um dataset
histórico no SQLite, todos os tickers desse dataset também entram automaticamente no
autocomplete; para códigos sem cadastro de nome, o próprio ticker é exibido. A entrada
manual continua aceita para ativos fora dessa lista.

O botão **Atualizar universo** consulta `GET /api/universe` e carrega ações e units do
catálogo público da brapi.dev, ordenadas por volume negociado, com busca por ticker, empresa
ou setor. Essa área é uma visão geral de mercado; ela não substitui o ranking histórico da
análise individual e ainda não inclui BDRs, ETFs ou fundos.

Depois de importar um dataset no SQLite, o botão **Calcular ranking histórico local** usa
`GET /api/database/ranking` para calcular o score técnico sem novas consultas ao Yahoo Finance.
O dataset mais recente é usado por padrão; a API também aceita `dataset_id` para escolher uma
versão anterior. A tabela exibe também o último preço de fechamento disponível para cada ativo.

Para importar uma base histórica COTAHIST já baixada pelo usuário, use:

```bash
./.venv/bin/acoes --import-cotahist COTAHIST_2026.TXT --output historico.json
./.venv/bin/acoes --import-cotahist COTAHIST_2026.TXT --database mercado.db
./.venv/bin/acoes --import-cotahist databasesB3 --database mercado.db
```

Arquivos `.ZIP` também são aceitos, assim como uma pasta contendo vários anos. O importador usa registros de detalhe do lote padrão,
converte o fechamento para reais e mantém a data mais recente por ativo. Os preços originais
da B3 não são ajustados automaticamente por dividendos ou desdobramentos; essa distinção fica
registrada como limitação da fonte.

Quando a fonte não entrega P/L, P/VP ou dividend yield, a tela mantém o valor como `n/d` e
exibe o motivo retornado pela fonte. Isso evita preencher indicadores com estimativas não
verificadas; a análise técnica continua separada. Erros de ativos também aparecem por código,
com a mensagem original do provedor.

Na área de resultados, as notícias são buscadas automaticamente por feeds RSS/Atom públicos
 padrão de portais de mercado e fontes institucionais (InfoMoney, Money Times, Seu Dinheiro,
Exame, Suno, Brazil Journal, Valor Econômico, Agência Brasil, Gov.br, B3 e CVM). A lista padrão
tem 15 feeds públicos; fontes que retornavam erros recorrentes foram removidas. Após uma análise, a
interface atualiza o contexto imediatamente e repete a consulta a cada 15 minutos enquanto a
tela estiver aberta. O snapshot é persistido no SQLite, classifica manchetes como positivas,
negativas ou incertas e sinaliza mudança de contexto entre consultas. Para uma instalação
avançada, é possível substituir ou complementar as fontes padrão com um arquivo opcional:

```json
{
  "feeds": {
    "https://exemplo.org/feed.xml": "Portal econômico"
  },
  "ticker_map": {
    "PETR4.SA": ["PETR4", "Petrobras"]
  }
}
```

Se quiser usar essa configuração própria, defina a variável antes de iniciar a API:

```bash
export ACOES_NEWS_CONFIG=/caminho/para/noticias.json
./.venv/bin/acoes-api
```
