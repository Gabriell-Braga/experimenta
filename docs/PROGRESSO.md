# Progresso
**Status:** Fase 23 concluída (QA rodada 4)
**Fase atual:** 23
**Tarefa atual:** —
**Última atualização:** 2026-11-24 13:37
**Próximo passo:** gravar `CLOUDFLARE_API_TOKEN` no GitHub (deploy automático); ligar "Eventos do GTM" e "user_id" nas integrações do demo se quiser vê-los) e os passos humanos de docs/CONFORMIDADE.md.

## Bloqueios / perguntas para os humanos
- Certificações (ISO 27001/27701/27017/27018, SOC 2 Tipo II, PCI DSS) exigem auditor externo, período de operação com evidências e orçamento: ver docs/CONFORMIDADE.md, seções 3 e 4. Decisões humanas: contratar certificadora/auditor e teste de invasão, nomear encarregado (DPO), confirmar o e-mail de segurança (provisório `security@gabrielbraga.app` em SECURITY.md, security.txt e /seguranca), assinar as políticas de docs/seguranca e revisar o DPA com jurídico, ligar proteção de branch + 2FA no GitHub/Cloudflare.
- CPU do Worker grátis (10 ms) não basta para o Painel em produção ("Failed to fetch", ver 2026-10-20 02:53). Escolher: Workers Paid (US$ 5/mês) ou agregados diários no D1.
- Snippet: adotado o alvo es2020 na fase 21 (D-102) e o modo edição/QA foram para bundles sob demanda (D-104); runtime em 9.914 B gzip. Revisar se perder Safari < 13.1/Chrome < 80 for problema para algum cliente.
- Integrações da 19.1 (HubSpot, Salesforce, Shopify, WordPress) não foram validadas com contas reais (o plugin do WordPress passou no `php -l` do PHP 8.3 em 2026-10-20 13:42): testar numa conta de cada antes de anunciar.
- SDKs de PHP, Go e Java (19.2) rodam no CI (.github/workflows/sdks.yml) e não na máquina de desenvolvimento (só Python 3.11 instalado). Na entrega foram validados uma vez com PHP 8.3, Go 1.22 e JDK 11 + Maven portáteis baixados num diretório temporário; o primeiro push confirma o workflow (matrizes PHP 8.1/8.4, Go 1.21/1.24, Java 11/21, Python 3.10/3.13). Os SDKs não estão publicados em PyPI/Packagist/Maven Central: instalação pelo repositório (decidir se e onde publicar).
- SDK React Native (19.3) testado só no Node (Vitest com stub do react-native), não num app RN real (iOS/Android); o ajuste do SDK Java para Android (HttpURLConnection) não foi rodado num Android real. Validar num app de exemplo antes de anunciar. Pacote não publicado no npm.
- Exportação agendada (19.4) para S3/R2/GCS e BigQuery não foi validada com contas reais (só servidores falsos; SigV4 conferido com os vetores oficiais da AWS): testar com um bucket e um dataset de verdade antes de anunciar. Webhooks: reenvios de minutos dependem de tráfego da conta; sem tráfego, até 1 h (job de hora em hora).
- Perguntas anteriores respondidas em docs/DECISOES.md D-033.

## Histórico
### 2026-10-14 03:34 — Seção 1.1 (setup) concluída
- O que foi feito: git init, docs/PLANO.md, docs/PROGRESSO.md, docs/DECISOES.md, CLAUDE.md.
- Arquivos principais: docs/*, CLAUDE.md
- Como testar manualmente: n/a
- Observações: máquina sem Docker; ver DECISOES.md (D-001).

### 2026-10-14 03:36 — Tarefa 0.1 concluída
- O que foi feito: pnpm workspaces, Turborepo, tsconfig.base estrito, ESLint flat + typescript-eslint, Prettier, Vitest; packages/shared esqueleto.
- Arquivos principais: package.json, turbo.json, tsconfig.base.json, eslint.config.js, .prettierrc.json
- Como testar manualmente: pnpm install && pnpm lint && pnpm test && pnpm typecheck
- Observações: pacotes internos exportam src/*.ts direto (sem build).

### 2026-10-14 03:39 — Tarefa 0.2 concluída
- O que foi feito: docker-compose.yml (Postgres 16), scripts/dev.mjs (fallback PGlite), apps/api mínimo Hono com /health e createDb (postgres-js ou PGlite).
- Arquivos principais: docker-compose.yml, scripts/dev.mjs, apps/api/src/{db,app,server}.ts
- Como testar manualmente: pnpm dev; curl localhost:4000/health → {"ok":true}
- Observações: PGlite permite só um processo por dataDir.

### 2026-10-14 03:41 — Tarefa 0.3 concluída
- O que foi feito: apps/demo com Vite multi-page: index.html (ids estáveis, data-testid, id gerado a8f3c91e, lista p/ nth-of-type, img, form, banner que aparece após 800 ms), produto.html, obrigado.html, SPA React em /spa/ (rotas /, /planos, /sobre, classes emotion css-*).
- Arquivos principais: apps/demo/{index,produto,obrigado}.html, apps/demo/src/spa/App.tsx, apps/demo/vite.config.ts
- Como testar manualmente: pnpm --filter @abtest/demo dev; abrir http://localhost:5180 e http://localhost:5180/spa/planos
- Observações: fallback de rota da SPA via plugin no dev server.

### 2026-10-14 03:42 — Tarefa 0.4 concluída
- O que foi feito: schemas zod de operações (11 tipos), alvo/impressão digital, experimento, segmentação, metas, variações (customCSS/JS, redirect), anti-flicker, config publicada, eventos de tracking. 18 testes.
- Arquivos principais: packages/shared/src/{operations,experiment,config,events}.ts
- Como testar manualmente: pnpm --filter @abtest/shared test
- Observações: protocolo RPC entra na tarefa 3.1. Ver D-004.

### Resumo da Fase 0 — Fundação
- Entregue: monorepo pnpm + Turborepo + TS estrito + ESLint/Prettier + Vitest; docker-compose com fallback PGlite; API mínima (/health); demo estático + SPA React (emotion); contrato zod em packages/shared.
- Limitações: Docker não testado nesta máquina (sem Docker); `pnpm dev` validado via PGlite.
- Como testar: `pnpm install && pnpm lint && pnpm test && pnpm dev` (API :4000, demo :5180).

### 2026-10-14 03:44 — Tarefa 1.1 concluída
- O que foi feito: isGeneratedToken/isStableClass (CSS-in-JS, CSS Modules, hashes, uuid, ids de framework, classes de estado); generateSelector com prioridade id → data-* → atributos semânticos → classes → caminho ancorado → nth-of-type, alternates e fragilidade.
- Arquivos principais: packages/selector/src/{stability,generate}.ts
- Como testar manualmente: pnpm --filter @abtest/selector test
- Observações: todo seletor gerado é validado como único no documento.

### 2026-10-14 03:46 — Tarefa 1.2 concluída
- O que foi feito: fingerprint(el); resolveTarget (principal → alternativos → impressão digital) com via e seletor curado; findByFingerprint com limiar e margem.
- Arquivos principais: packages/selector/src/{fingerprint,resolve}.ts
- Como testar manualmente: pnpm --filter @abtest/selector test
- Observações: ver D-005.

### 2026-10-14 03:49 — Tarefa 1.3 concluída
- O que foi feito: applyToElement (11 tipos, cada um com undo), applyOperations com ordem, WeakSet global por operação, espera via MutationObserver, timeout a partir do DOMContentLoaded, callbacks onApplied/onFailed, revert.
- Arquivos principais: packages/snippet/src/engine/{operations,apply}.ts
- Como testar manualmente: pnpm --filter @abtest/snippet test
- Observações: ver D-006.

### 2026-10-14 03:50 — Tarefa 1.4 concluída
- O que foi feito: modo persist (reaplica em nós recriados por re-render) e testes de DOM mutável: lotes, âncora tardia, re-render com/sem persist, cura por impressão digital, stop, revert após re-render.
- Arquivos principais: packages/snippet/src/engine/{apply.ts,dom-changes.test.ts,apply.test.ts}
- Como testar manualmente: pnpm --filter @abtest/snippet test
- Observações: ver D-007.

### Resumo da Fase 1 — Motor de operações e seletores
- Entregue: packages/selector (geração com prioridades + detecção de tokens gerados, impressão digital, resolução com cura) e motor em packages/snippet/src/engine (11 tipos de operação com undo, ordem, idempotência, espera por MutationObserver, modo persist, revert).
- Limitações: cura por impressão digital usa heurística simples (D-005); persist não detecta re-render que mantém o mesmo nó (D-007).
- Como testar: `pnpm --filter @abtest/selector test` e `pnpm --filter @abtest/snippet test`.

### 2026-10-14 03:52 — Tarefa 2.1 concluída
- O que foi feito: getVisitor (cookie first-party _abt_vid + fallback localStorage, novo/recorrente via sessionStorage), detectDevice, isBot, matchUrl/matchSegmentation (URL exata/contém/regex com exclusão, dispositivo, query, novo/recorrente), readConfig.
- Arquivos principais: packages/snippet/src/{env,segment,config}.ts
- Como testar manualmente: pnpm --filter @abtest/snippet test
- Observações: config embutida no JS da conta, ver D-008.

### 2026-10-14 03:53 — Tarefa 2.2 concluída
- O que foi feito: murmurhash3 x86_32 (vetores de referência), chooseVariation com tráfego e pesos, assign com persistência. Testes: 10.000 visitantes ~50/50, 20/30/50, tráfego 30%, consistência, independência entre experimentos.
- Arquivos principais: packages/snippet/src/bucket.ts
- Como testar manualmente: pnpm --filter @abtest/snippet exec vitest run src/bucket.test.ts
- Observações: ver D-009.

### 2026-10-14 03:57 — Tarefa 2.3 concluída
- O que foi feito: antiflicker.ts (por elemento e página, timeout), runtime.ts (bots, visitante, segmentação, bucketing, redirect, customCSS/JS, applyOperations persist, eventos exposure/selector_failed/selector_healed via sink), main.ts + build esbuild, snippet no head das páginas demo, pacote e2e com Playwright.
- Arquivos principais: packages/snippet/src/{antiflicker,runtime,main}.ts, packages/snippet/build.mjs, e2e/
- Como testar manualmente: pnpm e2e; ou pnpm --filter @abtest/snippet build e abrir o demo com um /cdn/demo.js publicado (fase 4).
- Observações: runtime 4,7 KB gzip. Ver D-010.

### 2026-10-14 03:58 — Tarefa 2.4 concluída
- O que foi feito: spa.ts (watchLocation com patch de pushState/replaceState + popstate), runtime reavalia na navegação, revert de experimentos que deixam de casar, onNavigate e stop().
- Arquivos principais: packages/snippet/src/{spa,runtime}.ts, e2e/tests/spa.spec.ts
- Como testar manualmente: pnpm e2e (spa.spec.ts)
- Observações: ver D-011.

### 2026-10-14 04:02 — Tarefa 2.5 concluída
- O que foi feito: tracker.ts (lote, sendBeacon text/plain, flush em conversão/pagehide, CustomEvent abt:event, adaptadores), goals.ts (click, pageview, formSubmit, custom), qa.ts (ab_force persistido na sessão, selo em Shadow DOM), main.ts (window.abq/window.abt), campo qa nos eventos, docs/EVENTOS.md.
- Arquivos principais: packages/snippet/src/{tracker,goals,qa,main}.ts, docs/EVENTOS.md, e2e/tests/tracking.spec.ts
- Como testar manualmente: pnpm e2e (tracking.spec.ts); no demo com snippet publicado, abrir /?ab_force=<exp>:<var>
- Observações: ver D-012.


### 2026-10-14 04:03 — Tarefa 2.6 concluída
- O que foi feito: build do snippet falha se passar de 10 KB gzip. Tamanho medido em 2026-10-14 04:02: dist/abt.js = 14.306 B minificado, **6.221 B gzip** (gzip -9: 6.257 B). Meta < 10 KB atendida com ~4 KB de folga.
- Arquivos principais: packages/snippet/build.mjs
- Como testar manualmente: pnpm --filter @abtest/snippet build
- Observações: a config embutida soma ao arquivo publicado e é medida à parte (D-008). Corrigida intermitência no spa.spec.ts (espera por frame após reload).

### Resumo da Fase 2 — Snippet de runtime
- Entregue: runtime `@abtest/snippet` (6,2 KB gzip): config embutida no JS da conta (D-008), visitante em cookie first-party + localStorage, segmentação (URL/dispositivo/query/novo-recorrente), bucketing murmurhash3 com tráfego, pesos e persistência, bots ignorados, anti-flicker por elemento (+ modo página, timeout 1500 ms), SPA (pushState/replaceState/popstate com revert), customCSS/JS, redirect, eventos (exposure/conversion/selector_failed/selector_healed) com sendBeacon em lote e adaptadores, metas (clique, URL, form, custom), modo QA com selo. Contrato em docs/EVENTOS.md.
- Testes: 51 unitários (snippet) + 8 E2E Playwright (anti-flicker por frames e pixels, SPA, tracking, QA, bots).
- Limitações: segmentação por dispositivo é por UA/largura no load; customJS roda via `<script>` inline (sites com CSP sem 'unsafe-inline' bloqueiam); sem deduplicação de conversões no cliente.
- Como testar: `pnpm --filter @abtest/snippet test`, `pnpm e2e`.

### 2026-10-14 04:06 — Tarefa 3.1 concluída
- O que foi feito: schemas do protocolo (ElementInfo, VariationPayload, ApplyResult, OperationDraft, métodos/eventos dos dois lados, envelope) e createPeer tipado com validação, timeout, origem exata e dispose.
- Arquivos principais: packages/shared/src/{rpc,rpc-peer}.ts
- Como testar manualmente: pnpm --filter @abtest/shared test
- Observações: ver D-013.

### 2026-10-14 04:12 — Tarefa 3.2 concluída
- O que foi feito: API com POST/GET /edit-sessions (token 15 min, CORS restrito, Origin conferido) e CDN local servida com ETag/cache curto; compileAccountScript/writeAccountFiles; snippet: editToken + bootEditor (token na API, hello com targetOrigin exato, ack do parent com token), modo edição não aplica experimentos; packages/agent mínimo (peer + ready).
- Arquivos principais: apps/api/src/{app,sessions,cdn,server}.ts, packages/snippet/src/editor.ts, packages/agent/src/{agent,main}.ts, e2e/tests/handshake.spec.ts
- Como testar manualmente: pnpm e2e (handshake.spec.ts) — a UI do editor chega na 3.5.
- Observações: ver D-014.

### 2026-10-14 04:21 — Tarefa 3.3 concluída
- O que foi feito: inspect.ts (ElementInfo: seletor+alternativos+impressão digital, fragilidade, estilos computados, atributos, breadcrumb), overlay.ts (Shadow DOM: contorno/label de hover e seleção, breadcrumb clicável), agent.ts (modos edit/browse, bloqueio de eventos do site, select/highlight/applyVariation com revert, navigated em SPA). Helper e2e/host.ts imita o app.
- Arquivos principais: packages/agent/src/{agent,overlay,inspect}.ts, e2e/host.ts, e2e/tests/agent-select.spec.ts
- Como testar manualmente: pnpm e2e (agent-select.spec.ts)
- Observações: ver D-015.

### 2026-10-14 04:24 — Tarefa 3.4 concluída
- O que foi feito: editing.ts (edição inline com setText/setHTML, arrastar com indicador antes/depois/dentro, menu de contexto: editar, trocar imagem, esconder, remover, inserir antes/depois, copiar seletor, selecionar pai), overlay com alça, menu, indicador de drop e toast.
- Arquivos principais: packages/agent/src/{editing,overlay,agent}.ts, e2e/tests/agent-edit.spec.ts
- Como testar manualmente: pnpm e2e (agent-edit.spec.ts)
- Observações: ver D-016.

### 2026-10-14 04:28 — Tarefa 3.5 concluída
- O que foi feito: apps/editor (React 18 + Vite 6 + Tailwind 4): store com histórico, connectAgent (hello-ack + peer), TopBar (abas de variação, Editar/Navegar/Preview, dispositivo, desfazer/refazer, URL, status, salvar), PromptDialog (<dialog>), sincronização modo/variação a cada ready; atalhos de teclado.
- Arquivos principais: apps/editor/src/{App.tsx,store.ts,connection.ts,api.ts,components/TopBar.tsx,components/PromptDialog.tsx}, e2e/tests/editor-ui.spec.ts
- Como testar manualmente: pnpm dev; abrir http://localhost:5173 (demo em :5180, API em :4000); duplo clique no título, Navegar/Preview, abas.
- Observações: ver D-017.

### 2026-10-14 04:31 — Tarefa 3.6 concluída
- O que foi feito: PropertiesPanel (seletor + fragilidade + breadcrumb; texto, tipografia, cores, espaçamento, borda, atributos) e upsertOperation/findEquivalent/coalesceKey no store.
- Arquivos principais: apps/editor/src/components/PropertiesPanel.tsx, apps/editor/src/store.ts, e2e/tests/editor-properties.spec.ts
- Como testar manualmente: pnpm dev → http://localhost:5173, clicar no botão 'Comprar agora' e mudar fundo/tamanho/href no painel.
- Observações: ver D-018.

### 2026-10-14 04:34 — Tarefa 3.7 concluída
- O que foi feito: ChangesPanel (descrição, destacar, selecionar, ↑/↓, excluir, falha/curado), CodePanel com Monaco local e lazy (customCSS ao vivo, customJS com opt-in), abas da barra lateral, coalescência do código no histórico.
- Arquivos principais: apps/editor/src/components/{ChangesPanel,CodePanel}.tsx, apps/editor/src/describe.ts, apps/editor/src/App.tsx, e2e/tests/editor-changes.spec.ts
- Como testar manualmente: pnpm dev → editor → aba Alterações / CSS-JS.
- Observações: ver D-019.

### 2026-10-14 04:36 — Tarefa 3.8 concluída
- O que foi feito: e2e/tests/editor-flow.spec.ts — no editor real: texto (inline), cor (painel), esconder (menu), mover (arrastar), CSS custom (Monaco); conferido ao vivo, controle intacto, após salvar+recarregar o editor e após navegar no iframe.
- Arquivos principais: e2e/tests/editor-flow.spec.ts
- Como testar manualmente: pnpm e2e tests/editor-flow.spec.ts (ou o fluxo à mão em http://localhost:5173)
- Observações: persistência ainda em localStorage; passa para a API na fase 4.

### Resumo da Fase 3 — Editor (núcleo)
- Entregue: protocolo RPC tipado/validado (shared/rpc*), handshake seguro de 3 fatores (token na API + origin exato + parâmetro), agent em Shadow DOM (hover, seleção, breadcrumb, edição inline, arrastar, menu de contexto, applyVariation com revert), app do editor (React/Vite/Tailwind) com abas de variação, Editar/Navegar/Preview, dispositivos, desfazer/refazer, painel de propriedades, lista de alterações com alerta de falha/cura, CSS/JS com Monaco local.
- Testes: unitários em shared/agent/editor/api/snippet + E2E (handshake, agent, editor UI, propriedades, alterações, fluxo completo).
- Limitações: rascunho salvo em localStorage (API na fase 4); sessões de edição em memória; dispositivo só muda largura (não o UA); sem autenticação ainda.
- Como testar: `pnpm dev` e abrir http://localhost:5173; `pnpm e2e`.

### 2026-10-14 04:39 — Tarefa 4.1 concluída
- O que foi feito: schema Drizzle (8 tabelas, account_id em todas), migração gerada e aplicada no createDb, repositório com isolamento por conta, versões a cada salvamento, hash de senha scrypt.
- Arquivos principais: apps/api/src/{schema,repo,db}.ts, apps/api/drizzle/
- Como testar manualmente: pnpm --filter @abtest/api test
- Observações: ver D-020.

### 2026-10-14 04:44 — Tarefa 4.2 concluída
- O que foi feito: rotas OpenAPI (auth/login, me, projects, experiments CRUD + versões, edit-sessions autenticado, publish), JWT + papéis, seed de dev, editor com login/lista/abrir por ?exp e salvar na API; E2E atualizados (login e sessão autenticada).
- Arquivos principais: apps/api/src/{app,auth,seed}.ts, apps/editor/src/{App,EditorView,api}.ts(x), e2e/editor.ts, e2e/host.ts
- Como testar manualmente: pnpm dev → http://localhost:5173 (demo@abtest.dev / demo1234); http://localhost:4000/docs
- Observações: ver D-021.

### 2026-10-14 04:46 — Tarefa 4.3 concluída
- O que foi feito: publish.ts (compila running, versiona, regra de customJS, grava CDN), tabela events + POST /collect com validação e deduplicação, rota /publish ligada no server.
- Arquivos principais: apps/api/src/{publish,app,repo,schema}.ts, apps/api/drizzle/0001_*.sql
- Como testar manualmente: pnpm dev; no editor salvar um experimento running e chamar POST /publish (botão na 4.4); conferir cdn/demo.json.
- Observações: ver D-022.

### 2026-10-14 04:50 — Tarefa 4.4 concluída
- O que foi feito: SettingsPanel (status, tráfego, pesos, URLs, metas), botão Publicar (salva + /publish + aviso), patchExperiment/setWeight no store; E2E publish-flow: criar → editar → configurar → publicar → visitante real vê a variação e converte (/collect real) → pausar e republicar devolve o controle.
- Arquivos principais: apps/editor/src/components/SettingsPanel.tsx, apps/editor/src/EditorView.tsx, e2e/tests/publish-flow.spec.ts, e2e/reset-cdn.mjs
- Como testar manualmente: pnpm dev → editor → Config → Em execução + pesos → Publicar → abrir http://localhost:5180 em janela anônima.
- Observações: ver D-023.

### Resumo da Fase 4 — API, persistência e publicação
- Entregue: schema Postgres/Drizzle multi-tenant (account_id em tudo) com migrações automáticas (PGlite em dev/testes), API Hono + OpenAPI 3.1 (/openapi.json, /docs), JWT + papéis + permissão de customJS, versões a cada salvamento, publicação compilando JSON + JS por conta na CDN local, coleta de eventos (/collect) com deduplicação, editor com login, lista de experimentos, configurações (status/tráfego/pesos/URLs/metas) e Publicar.
- Testes: API (rotas, permissões, isolamento, publicação, coleta) + E2E do fluxo completo com visitante real.
- Limitações: sem refresh token/SSO; sessões de edição em memória; sem rate limit no /collect; "Publicar" publica a conta inteira (por design, um arquivo por conta); docker-compose não testado nesta máquina (PGlite usado).
- Como testar: `pnpm dev` → http://localhost:5173 (demo@abtest.dev / demo1234); `pnpm e2e`.

### 2026-10-14 04:53 — Tarefa 5.1 concluída
- O que foi feito: apps/extension (MV3): session.ts (regras DNR por aba/sub_frame/origin, validação do pedido, expiração, storage), sw.ts, bridge.ts (ponte app↔SW), content.ts (injeta o script da conta se o site não tem snippet), build com manifest; snippet marca data-abt-editor; editor tenta a extensão após 5 s sem conexão e avisa se não houver.
- Arquivos principais: apps/extension/src/*, apps/extension/build.mjs, apps/editor/src/{extension.ts,EditorView.tsx}
- Como testar manualmente: pnpm --filter @abtest/extension build; chrome://extensions → modo desenvolvedor → carregar apps/extension/dist; abrir no editor um site que bloqueia iframe (5.2).
- Observações: ver D-024 (SameSite não reescrito).

### 2026-10-14 04:55 — Tarefa 5.2 concluída
- O que foi feito: demo /bloqueado/com-snippet.html e /bloqueado/sem-snippet.html com X-Frame-Options DENY + CSP frame-ancestors 'none' (middleware do Vite); E2E com Chromium + extensão carregada: fallback automático e edição no site bloqueado, injeção em site sem snippet, outra aba continua bloqueada, aviso quando não há extensão.
- Arquivos principais: apps/demo/bloqueado/*.html, apps/demo/vite.config.ts, e2e/tests/extension.spec.ts
- Como testar manualmente: carregar apps/extension/dist no Chrome; no editor, URL http://localhost:5180/bloqueado/sem-snippet.html
- Observações: SameSite não reescrito (D-024).

### Resumo da Fase 5 — Extensão Chrome
- Entregue: extensão MV3 com ponte app↔service worker, regras declarativeNetRequest de sessão restritas à aba do editor/sub_frame/origin do site (remove XFO e CSP), expiração e limpeza, injeção do script da conta em sites sem snippet; editor com fallback automático e aviso.
- Testes: unitários das regras/sessões + E2E com Chromium real carregando a extensão.
- Limitações: SameSite de cookies não reescrito (D-024); CSP removido por inteiro durante a sessão (só no iframe da aba do editor); ponte configurada por build (`EDITOR_ORIGINS`).
- Como testar: `pnpm --filter @abtest/extension build`, carregar `apps/extension/dist`; `pnpm e2e tests/extension.spec.ts`.

### 2026-10-14 04:59 — Tarefa 6.1 concluída
- O que foi feito: GET /experiments/{id}/health (agregação SQL por operação e exposições), HealthPanel no editor (estado por alteração, taxa, seletor curado, adotar seletor), testes API + E2E. Corrigida colisão da chave de experimento novo (sufixo aleatório).
- Arquivos principais: apps/api/src/{repo,app}.ts, apps/editor/src/components/HealthPanel.tsx, e2e/tests/health.spec.ts
- Como testar manualmente: publicar um experimento, mudar o HTML do demo para quebrar um seletor, visitar o site e abrir a aba Saúde.
- Observações: ver D-025.

### 2026-10-14 08:16 — Tarefa 6.2 concluída
- O que foi feito: selectorFragility no packages/selector; editor mostra dica no painel, aviso ao criar alteração frágil e ⚠ na lista.
- Arquivos principais: packages/selector/src/fragility.ts, apps/editor/src/{EditorView.tsx,components/ChangesPanel.tsx,components/PropertiesPanel.tsx}, e2e/tests/fragile.spec.ts
- Como testar manualmente: no editor, esconder um item da lista 'Por que escolher' (sem classe/id).
- Observações: ver D-026.

### 2026-10-14 08:19 — Tarefa 6.3 concluída
- O que foi feito: conflicts.ts (alvos normalizados + sobreposição de páginas/dispositivos), GET /experiments/{id}/conflicts, editor mostra conflitos na lista e avisa ao publicar.
- Arquivos principais: apps/api/src/{conflicts,app,repo}.ts, apps/editor/src/{EditorView.tsx,components/ChangesPanel.tsx}, e2e/tests/conflicts.spec.ts
- Como testar manualmente: criar dois experimentos alterando o título da home; aba Alterações do segundo mostra ⚔.
- Observações: ver D-027.

### 2026-10-14 08:21 — Tarefa 6.4 concluída
- O que foi feito: GET /experiments/{id}/versions/{v} e POST .../restore (nova versão, histórico preservado); VersionsPanel no editor (lista, restaurar com confirmação); abas da barra lateral quebram linha.
- Arquivos principais: apps/api/src/app.ts, apps/editor/src/components/VersionsPanel.tsx, e2e/tests/versions.spec.ts
- Como testar manualmente: salvar duas vezes um experimento, aba Versões → Restaurar v1.
- Observações: ver D-028.

### Resumo da Fase 6 — Robustez
- Entregue: painel de saúde (falhas/curas por alteração a partir dos eventos, adotar seletor curado), aviso de seletor frágil (painel, criação e lista), detecção de conflito entre experimentos no mesmo elemento (lista + aviso ao publicar), histórico de versões com restauração append-only.
- Testes: unitários (selectorFragility, conflicts, health, versões) + E2E (health, fragile, conflicts, versions).
- Limitações: conflito usa heurística de sobreposição de páginas (página de referência × segmentação); saúde depende de eventos coletados pela nossa API (sem retenção/expurgo ainda).
- Como testar: `pnpm test`, `pnpm e2e`; no editor, abas Saúde, Alterações e Versões.

### 2026-10-14 08:27 — Tarefa 7.1 concluída
- O que foi feito: heatmap.ts no snippet (amostragem, cliques com posição relativa ao elemento, profundidade de scroll por página/SPA, variações ativas e dispositivo), tipos click/scroll no schema, publicação inclui heatmap.sampleRate, coleta grava eventos sem experimento.
- Arquivos principais: packages/snippet/src/heatmap.ts, packages/shared/src/{events,config}.ts, apps/api/src/{publish,repo,server}.ts, e2e/tests/tracking.spec.ts
- Como testar manualmente: publicar; navegar no demo; ver eventos click/scroll chegando em /collect (DevTools → Network).
- Observações: ver D-029.

### 2026-10-14 08:29 — Tarefa 7.2 concluída
- O que foi feito: GET /heatmap (cliques por seletor com pontos, alcance de scroll; filtros variação/dispositivo; normalização da página), normalizePage, documentação de click/scroll e da agregação em docs/EVENTOS.md.
- Arquivos principais: apps/api/src/{repo,app}.ts, docs/EVENTOS.md
- Como testar manualmente: navegar no demo publicado e GET http://localhost:4000/heatmap?url=http://localhost:5180/ com token.
- Observações: ver D-030.

### 2026-10-14 08:33 — Tarefa 7.3 concluída
- O que foi feito: createHeatmapLayer no agent (canvas colorizado, badges por elemento, faixas de scroll, redesenho em scroll/resize), RPC showHeatmap/hideHeatmap, modo 'Mapa de calor' no editor com filtros de variação e dispositivo, lista dos elementos mais clicados.
- Arquivos principais: packages/agent/src/heatmap.ts, packages/shared/src/rpc.ts, apps/editor/src/{EditorView.tsx,components/HeatmapPanel.tsx,components/TopBar.tsx}, e2e/tests/heatmap.spec.ts
- Como testar manualmente: publicar um experimento com HEATMAP_SAMPLE_RATE=1, clicar no demo, abrir o editor → Mapa de calor.
- Observações: ver D-031.

### Resumo da Fase 7 — Mapa de calor e mapa de cliques
- Entregue: captura no snippet (cliques com posição relativa ao elemento, profundidade de scroll por página/SPA, amostragem determinística, variações ativas e dispositivo), agregação `GET /heatmap` com filtros, overlay no agent (canvas colorizado, contagem por elemento, faixas de scroll) e modo "Mapa de calor" no editor.
- Limitações: agregação feita na leitura (sem pré-agregação/retenção); amostragem global por env (`HEATMAP_SAMPLE_RATE`); seletor do clique é caminho nth-of-type (pode não achar o elemento se o layout mudar muito — o painel informa quantos faltam).
- Como testar: `pnpm e2e tests/heatmap.spec.ts tests/tracking.spec.ts`.

### Resumo final do plano
- Todas as tarefas 0.1–7.3 concluídas com testes passando: 189 unitários (Vitest, 8 workspaces) + 37 E2E (Playwright, inclusive Chrome com a extensão carregada).
- Snippet: 7,2 KB gzip (meta < 10 KB).
- Pendências para os humanos: ver "Bloqueios / perguntas" (SameSite na extensão; config embutida no JS).
- Como subir tudo: `pnpm install && pnpm dev` → editor http://localhost:5173 (demo@abtest.dev / demo1234), API http://localhost:4000/docs, demo http://localhost:5180.

### 2026-10-14 14:15 — Deploy na Cloudflare e perguntas respondidas (fora do plano original)
- O que foi feito: API em Worker com D1 + KV (repositório D1 com o mesmo contrato do Postgres; suíte da API roda contra os dois), editor e demo como Workers estáticos, script `pnpm deploy:cf`, smoke test de produção. Perguntas abertas decididas (D-033): config embutida mantida; extensão passa a reescrever SameSite dos cookies do site durante a sessão, com restauração (D-034).
- URLs: editor https://abtest-editor.hub-villa-deli.workers.dev · demo https://abtest-demo.hub-villa-deli.workers.dev · API https://abtest-api.hub-villa-deli.workers.dev/docs · extensão /abtest-extension.zip no editor.
- Como testar: docs/DEPLOY.md (smoke: `PROD_PASSWORD=... pnpm --filter @abtest/e2e exec playwright test -c playwright.prod.config.ts`).
- Observações: usuários de produção usam a senha do segredo SEED_PASSWORD (definida só na criação; trocar a senha exige atualizar o usuário). Dev local: apagado .data/pglite (hashes antigos em scrypt).

### 2026-10-14 15:09 — Performance, redesign e loja de teste complexa (pedido pós-plano)
- O que foi feito: API em produção ~3–4× mais rápida (leituras em lote no D1, KV em paralelo, Smart Placement; editor sem chamadas encadeadas); redesign do login, lista em tabela (filtros, busca, ações rápidas, criar via modal) e editor (barra em duas linhas, estados de salvar/publicar, toasts, aviso de sair sem salvar, overlay de conexão); segmentação acompanha a página editada; site complexo /loja/ no demo; correções achadas pelos testes (seletor com id numérico em data-*, corrida no modal de criação, corrida da sessão da extensão ao trocar de domínio). Ver D-035.
- Arquivos principais: apps/editor/src/{App.tsx,EditorView.tsx,ui.tsx,components/TopBar.tsx}, apps/api/src/{repo-d1.ts,app.ts,publish.ts,cdn.ts,worker.ts}, apps/demo/loja/*, e2e/tests/loja.spec.ts
- Como testar manualmente: https://abtest-editor.hub-villa-deli.workers.dev → Novo experimento → atalho "Loja completa".
- Observações: tempos medidos em produção — salvar ~0,5–0,7 s, publicar ~0,85 s (antes 1 s e 3,6 s).

### 2026-10-14 22:48 — Tarefas 8.1–8.4 concluídas (feedback dos primeiros usuários)
- O que foi feito: engine não reaplica operação em outro elemento enquanto o original segue na página (HTML inserido duplicava; arrastar/remover por seletor de posição andava em cadeia); edição de texto ignora nós inseridos; menu "Editar HTML"; diálogo de HTML maior; CSS/JS com botão Expandir (janela grande); Configurações saíram da barra lateral para uma janela própria (botão na barra superior) com "Escolher no site" para a meta, aviso quando falta o seletor e regra de URL nova vazia com foco.
- Arquivos principais: packages/snippet/src/engine/apply.ts, packages/agent/src/editing.ts, apps/editor/src/{EditorView.tsx,components/SettingsPanel.tsx,components/CodePanel.tsx,components/TopBar.tsx,components/PromptDialog.tsx}
- Como testar manualmente: inserir HTML antes de um item de lista e mexer na página (não duplica); arrastar um card para depois do terceiro (fica); Configurações → Metas → Escolher no site → clicar no botão.
- Observações: ver D-037. "+ regra de URL" funcionava no Chromium (testado); a regra nova agora vem vazia e focada para ficar evidente.

### 2026-10-14 22:52 — Tarefa 8.5 concluída
- O que foi feito: coluna `accounts.heatmap_sample_rate` (Postgres + D1), `GET/PUT /account/settings` (PUT só owner), publicação usa a taxa da conta e cai no `HEATMAP_SAMPLE_RATE` quando vazia; menu do usuário → "Configurações da conta" (owner).
- Arquivos principais: apps/api/src/{schema,repo,repo-d1,app,publish}.ts, apps/api/drizzle/0002_*.sql, apps/api/migrations-d1/0002_account_settings.sql, apps/editor/src/{App.tsx,api.ts}
- Como testar manualmente: logar como owner → menu do usuário → Configurações da conta → 10 → publicar → `/cdn/demo.json` traz `heatmap.sampleRate: 0.1`.
- Observações: ver D-038. Deploy precisa de `wrangler d1 migrations apply` (já no `pnpm deploy:cf`).

### 2026-10-14 22:55 — Tarefa 8.6 concluída
- O que foi feito: expurgo dos eventos crus mais antigos que `EVENTS_RETENTION_DAYS` (padrão 90; 0 desliga) — no Node ao subir e a cada 24 h, no Worker por cron diário (04:00 UTC); detecção de rota de SPA também por `hashchange` e Navigation API (`currententrychange`).
- Arquivos principais: apps/api/src/{repo,repo-d1,server,worker}.ts, apps/api/wrangler.jsonc, packages/snippet/src/spa.ts
- Como testar manualmente: `EVENTS_RETENTION_DAYS=0` desliga; eventos antigos somem no próximo ciclo.
- Observações: ver D-039. Pré-agregação do mapa de calor continua adiada (agregação na leitura segura enquanto a retenção limita o volume).

### Resumo da Fase 8
- Entregue: correção da duplicação de HTML inserido e do arrastar que não fixava (engine), Editar HTML, CSS/JS em janela grande, configurações separadas da edição com meta escolhida no site, amostragem do mapa de calor por conta, retenção dos eventos e SPA mais robusta.
- Testes: unitários (engine persist, agent, API settings/expurgo, SPA) + 41 E2E.

### 2026-10-19 13:49 — Tarefa 9.1 concluída
- O que foi feito: Nova identidade visual (paleta quente, tinta + verde + lima, Fraunces/Inter Tight/JetBrains Mono, favicon/logo), moldura com menu lateral por módulo, roteamento ?view=, páginas Login/Experimentos/Instalação separadas, barra do editor em tinta.
- Arquivos principais: apps/editor/src/{index.css,ui.tsx,shell.tsx,nav.ts,App.tsx,pages/*,components/TopBar.tsx}
- Como testar manualmente: pnpm dev → http://localhost:5173 (login, lista, Instalação no menu, abrir um experimento).
- Observações: ver D-040.

### 2026-10-19 14:00 — Tarefa 9.2 concluída
- O que foi feito: Snippet: sessão (cookie 30 min), pageview em toda página/rota, comandos track/event/identify/set, perfil local; QA marca toda a sessão. API: colunas visitor_id/session_id, listEvents genérico (Postgres e D1), GET /analytics/overview e /events; rotas em src/routes. Editor: gráficos SVG próprios (charts.tsx, paleta validada) e tela Dados → Eventos (KPIs, série, rankings, fluxo ao vivo).
- Arquivos principais: packages/snippet/src/{data,env,runtime,main}.ts, apps/api/src/{routes/data.ts,analytics/overview.ts,http.ts,test-app.ts,repo.ts,repo-d1.ts}, apps/editor/src/{charts.tsx,pages/Events.tsx}
- Como testar manualmente: abrir o demo, rodar abq.push(['track','compra',10]) no console, ver em Dados → Eventos.
- Observações: ver D-041. Snippet 7,95 KB gzip.

### 2026-10-19 14:01 — Tarefa 9.3 concluída
- O que foi feito: packages/shared/src/stats.ts: posteriores Beta/Normal com Monte Carlo determinístico (prob. de vencer, de ser a melhor, perda esperada, intervalos, lift), z-test, Welch, SRM (qui-quadrado), tamanho de amostra, veredito.
- Arquivos principais: packages/shared/src/stats.ts, stats.test.ts
- Como testar manualmente: pnpm --filter @abtest/shared test
- Observações: ver D-042.

### 2026-10-19 14:09 — Tarefa 9.4 concluída
- O que foi feito: GET /experiments/{id}/report (visitantes, conversões únicas, receita, estatística bayesiana e frequentista por meta, série acumulada, SRM, duração estimada, filtro de dispositivo e período). Tela de relatório: manchete, tabela com faixa de intervalo 95%, receita, gráfico acumulado, comparar metas, CSV, imprimir; links na lista e no editor; meta primária nas configurações. pnpm seed:data.
- Arquivos principais: apps/api/src/{analytics/report.ts,routes/report.ts}, apps/editor/src/pages/Report.tsx, scripts/seed-data.ts, e2e/tests/report.spec.ts
- Como testar manualmente: pnpm seed:data → Experimentos → ícone de gráfico na linha 'Home: chamada Corra mais'.
- Observações: ver D-043.

### 2026-10-19 14:16 — Tarefa 10.1 concluída
- O que foi feito: Snippet detecta rage click, dead click e movimento do mouse (eventos frustration/move). /heatmap devolve movimento e frustração (filtros de dispositivo/variação). Agent desenha 5 modos (calor normalizado, cliques, scrollmap, movimento, frustração); painel com seletor de modo, resumo e lista de elementos. Gerador de dados com comportamento na home.
- Arquivos principais: packages/snippet/src/heatmap.ts, packages/agent/src/heatmap.ts, apps/api/src/analytics/behavior.ts, apps/editor/src/components/HeatmapPanel.tsx
- Como testar manualmente: pnpm seed:data → abrir 'Home: chamada Corra mais' → Mapa de calor → Frustração.
- Observações: ver D-044. Snippet 8,3 KB gzip.

### 2026-10-19 14:19 — Tarefa 10.2 concluída
- O que foi feito: GET /analytics/pages; tela Insights → Mapas de calor (lista de páginas) e visualizador em tela cheia sobre o site real (modos, filtros, largura por dispositivo); viewer pode abrir sessão de visualização.
- Arquivos principais: apps/api/src/analytics/pages.ts, apps/editor/src/pages/Heatmaps.tsx, e2e/tests/heatmaps-module.spec.ts
- Como testar manualmente: Insights → Mapas de calor → clicar numa página.
- Observações: ver D-045.

### 2026-10-19 14:26 — Tarefa 10.3 concluída
- O que foi feito: packages/insights (insights.js com rrweb, mascaramento, envio em blocos com divisão e keepalive); snippet carrega sob demanda para amostrados (heatmap.recordings/forms na config). API: POST /rec, tabelas recordings/recording_chunks (Postgres e D1), GET /recordings (filtros) e /recordings/{sessionId}; retenção.
- Arquivos principais: packages/insights/*, packages/snippet/src/insights.ts, apps/api/src/routes/recordings.ts, apps/api/src/{schema,repo,repo-d1}.ts, migrations
- Como testar manualmente: Navegar no demo e GET /recordings?days=1 com token.
- Observações: ver D-046.

### 2026-10-19 14:29 — Tarefa 10.4 concluída
- O que foi feito: Tela Insights → Gravações (filtros: período, dispositivo, página, duração, frustração, visitante) e player em tela cheia (rrweb Replayer, linha do tempo com marcadores clicáveis, velocidade, pular inatividade, escala do viewport, lista lateral de eventos).
- Arquivos principais: apps/editor/src/pages/Recordings.tsx, e2e/tests/recordings.spec.ts
- Como testar manualmente: Navegar no demo; Insights → Gravações → abrir a sessão.
- Observações: ver D-047.

### Resumo da Fase 9 — Plataforma CRO: nova cara + fundação de dados
- Entregue: identidade visual própria (paleta tinta/verde/lima, Fraunces + Inter Tight + JetBrains Mono, menu lateral por módulo), coleta de pageviews/eventos/identify com sessão e perfil local, motor estatístico (bayesiano + frequentista + SRM + amostra), relatório de experimento com receita, comparação de metas e CSV, gerador de dados `pnpm seed:data`.

### Resumo da Fase 10 — Behavior e Interaction Analytics
- Entregue: rage/dead clicks e movimento do mouse; overlay com 5 modos; módulo Mapas de calor independente de experimento; gravação de sessão com rrweb em bundle sob demanda (`insights.js`) e player com linha do tempo.
- Snippet: 8,5 KB gzip; insights.js: ~24 KB gzip (só amostrados).

### 2026-10-19 14:34 — Tarefa 11.1 concluída
- O que foi feito: insights.js mede formulários (tempo, hesitação, focos, re-preenchimento, preenchido, abandono) sem enviar valores; evento form; GET /analytics/forms; tela Insights → Formulários (funil chegaram/interagiram/enviaram + estatística por campo em 5 métricas); checkout no demo; gerador de dados com formulários.
- Arquivos principais: packages/insights/src/forms.ts, apps/api/src/analytics/forms.ts, apps/editor/src/pages/Forms.tsx, apps/demo/produto.html
- Como testar manualmente: Insights → Formulários (após pnpm seed:data).
- Observações: ver D-048.

### 2026-10-19 14:40 — Tarefa 11.2 concluída
- O que foi feito: Tabela/CRUD genérico de entidades (Postgres e D1, /entities/{kind} com schema por tipo). Funis: schema (passos URL/evento, janela), GET /analytics/funnel/{id} (ordem, janela, conversão, tempo mediano, abandono com próxima página, filtro de dispositivo); tela Insights → Funis com construtor de passos e relatório.
- Arquivos principais: packages/shared/src/entities.ts, apps/api/src/{routes/entities.ts,analytics/funnel.ts}, apps/editor/src/pages/Funnels.tsx
- Como testar manualmente: Insights → Funis → Novo funil (Home exata + /produto contém).
- Observações: ver D-049.

### 2026-10-19 14:42 — Tarefa 11.3 concluída
- O que foi feito: GET /analytics/journeys (entradas, saídas, bounce, caminhos, explorador de página); tela Insights → Jornadas com explorador clicável.
- Arquivos principais: apps/api/src/analytics/journeys.ts, apps/editor/src/pages/Journeys.tsx
- Como testar manualmente: Insights → Jornadas; clicar numa página para explorar.
- Observações: ver D-050.

### 2026-10-19 14:47 — Tarefa 11.4 concluída
- O que foi feito: GET /analytics/cohorts (semana/dia, retenção ou conversão acumulada); tela Insights → Coortes (matriz com escala sequencial); gerador de dados corrigido (ts inteiro, PRNG melhor, visitantes recorrentes).
- Arquivos principais: apps/api/src/analytics/cohorts.ts, apps/editor/src/pages/Cohorts.tsx, scripts/seed-data.ts
- Como testar manualmente: Insights → Coortes (após pnpm seed:data).
- Observações: ver D-051.

### Resumo da Fase 11 — Form e Journey Analytics
- Entregue: form analytics por campo (capturado no insights.js), entidades genéricas de configuração, funis com análise de abandono, jornadas com explorador de página e coortes de retenção/conversão.

### 2026-10-19 15:03 — Tarefa 12.1 concluída
- O que foi feito: Tipo de campanha no experimento (colunas JSON options/extra nos dois bancos), criação por tipo (A/B, URL dividida, MVT, personalização com holdout, rollout gradual, server-side), redirect editável, menu por tipo, página de campanha server-side com variáveis, gerador de combinações MVT (shared/mvt.ts), snippet ignora server-side, relatório de rollout.
- Arquivos principais: packages/shared/src/{experiment,mvt}.ts, apps/api/src/{schema,repo,repo-d1}.ts, apps/editor/src/{campaigns.ts,store.ts,pages/Experiments.tsx,pages/ServerExperiment.tsx,components/*}
- Como testar manualmente: Experimentos → Nova campanha → escolher o tipo.
- Observações: ver D-052. E2E completo em ambiente limpo: 46/46.

### 2026-10-19 15:07 — Tarefa 12.2 concluída
- O que foi feito: MVT: abas de seções × opções no editor (adicionar/renomear/remover), edição por opção com combinações regeneradas, relatório com efeito por seção.
- Arquivos principais: apps/editor/src/{store.ts,components/TopBar.tsx,pages/Report.tsx}, apps/api/src/analytics/report.ts, e2e/tests/mvt.spec.ts
- Como testar manualmente: Nova campanha → Multivariado → editar opção → + Seção.
- Observações: ver D-053.

### 2026-10-19 15:10 — Tarefa 12.3 concluída
- O que foi feito: banditWeights (Thompson + piso de 5%), rebalance/rebalanceAll com usuário de sistema sem permissão de JS, job de hora em hora (Node e cron do Worker), POST /experiments/{id}/rebalance, alternância nas Configurações e botão no relatório.
- Arquivos principais: packages/shared/src/stats.ts, apps/api/src/{bandit.ts,routes/report.ts,server.ts,worker.ts}, apps/api/wrangler.jsonc, apps/editor/src/{components/SettingsPanel.tsx,pages/Report.tsx}
- Como testar manualmente: Configurações → Alocação automática; Relatório → Rebalancear agora.
- Observações: ver D-054.

### Resumo da Fase 12 — Experimentação avançada
- Entregue: tipos de campanha (A/B, URL dividida, MVT, personalização com holdout, rollout gradual, server-side), teste multivariado com seções/combinações e efeito por seção, multi-armed bandit com rebalanceamento automático.

### 2026-10-19 15:17 — Tarefa 13.1 concluída
- O que foi feito: Schema de audiência (14 tipos de regra), avaliador no snippet com perfil local (caminhos, first-touch), gate no runtime, publicação das audiências usadas, tela Dados → Audiências com construtor de regras, seleção nas Configurações do experimento; mapa de calor movido para insights.js.
- Arquivos principais: packages/shared/src/entities.ts, packages/snippet/src/{audience,data,runtime,insights,main}.ts, packages/insights/src/heatmap.ts, apps/api/src/publish.ts, apps/editor/src/{pages/Audiences.tsx,components/SettingsPanel.tsx}
- Como testar manualmente: Dados → Audiências → Nova; abrir experimento → Configurações → marcar a audiência → Publicar.
- Observações: ver D-055. Snippet 8,5 KB.

### 2026-10-19 15:19 — Tarefa 13.2 concluída
- O que foi feito: renderTemplate/renderOperations no snippet com escape por contexto (HTML, URL, evento), aplicados na ativação da variação; dica no painel de texto.
- Arquivos principais: packages/snippet/src/dynamic.ts, apps/editor/src/components/PropertiesPanel.tsx
- Como testar manualmente: Texto da variação: 'Olá, {{attr.nome|visitante}}' → abq.push(['set',{nome:'Ana'}]) no site.
- Observações: ver D-056. Snippet 8,9 KB.

### 2026-10-19 18:25 — Tarefa 13.3 concluída
- O que foi feito: Schema popup + gatilhos + segmentação; packages/engage (engage.js: gatilhos, renderizador em Shadow DOM, frequência, eventos engage); snippet carrega sob demanda; publicação; GET /analytics/engage; tela Engajamento → Pop-ups com editor e pré-visualização real.
- Arquivos principais: packages/engage/*, packages/snippet/src/engage.ts, apps/api/src/{publish.ts,analytics/engage.ts}, apps/editor/src/{pages/Popups.tsx,components/EngageFields.tsx}
- Como testar manualmente: Engajamento → Novo pop-up → gatilho 'Ao carregar' → Salvar e publicar → abrir o demo.
- Observações: ver D-057.

### 2026-10-19 18:32 — Tarefa 13.4 concluída
- O que foi feito: Schema survey (7 tipos, lógica), widget passo a passo no engage.js, evento survey, publicação, GET /analytics/survey/{id} (NPS, CSAT, CES, distribuições, escolhas, palavras), telas Engajamento → Pesquisas (editor com pré-visualização interativa) e relatório.
- Arquivos principais: packages/engage/src/survey.ts, apps/api/src/analytics/surveys.ts, apps/editor/src/pages/Surveys.tsx
- Como testar manualmente: Engajamento → Pesquisas → Nova → 'Ao carregar' → publicar → responder no demo → abrir a pesquisa.
- Observações: ver D-058.

### 2026-10-19 18:43 — Tarefa 13.5 concluída
- O que foi feito: Comandos product/cart/purchase no snippet; modelo de recomendação (catálogo, co-visualização, comprados juntos, em alta, mais vendidos, por categoria) na CDN; estratégias puras compartilhadas; API pública /reco; rebuild por rota, publicação e job horário; vitrine no engage.js; loja demo integrada; tela Engajamento → Recomendações com pré-visualização.
- Arquivos principais: packages/shared/src/reco.ts, apps/api/src/reco.ts, packages/engage/src/reco.ts, apps/editor/src/pages/Recos.tsx, apps/demo/loja/loja.js
- Como testar manualmente: Engajamento → Recomendações → Nova vitrine (#produtos) → publicar → abrir /loja/.
- Observações: ver D-059.

### Resumo da Fase 13 — Segmentação, personalização e engajamento
- Entregue: audiências com 14 tipos de regra avaliadas no navegador, conteúdo dinâmico seguro, pop-ups/barras com gatilhos, pesquisas NPS/CSAT/CES com lógica e relatório, recomendações (cross-sell, upsell, próxima melhor oferta) com vitrine e API pública.
- Bundles: snippet 9,15 KB gzip; insights.js ~25 KB (amostrados); engage.js 6,8 KB (só com campanha publicada).

### 2026-10-19 18:47 — Tarefa 14.1 concluída
- O que foi feito: Grafo de identidade (identify), perfis unificados (GET /profiles com busca e resumo cross-device; GET /profiles/{id} com linha do tempo e gravações), telas Dados → Perfis e perfil; gerador com clientes em dois dispositivos.
- Arquivos principais: apps/api/src/{analytics/profiles.ts,routes/cdp.ts}, apps/editor/src/pages/Profiles.tsx
- Como testar manualmente: Dados → Perfis → Identificados → abrir um cliente.
- Observações: ver D-060.

### 2026-10-19 18:51 — Tarefa 14.2 concluída
- O que foi feito: Entidade segment (regras sobre o perfil), GET /profiles/segments/{id} (membros, CSV), GET /decide (segmentos, campanhas server-side, próxima melhor oferta), tela Dados → Segmentos com construtor, membros, exportação e documentação da API.
- Arquivos principais: packages/shared/src/entities.ts, apps/api/src/{analytics/profiles.ts,routes/cdp.ts}, apps/editor/src/pages/Segments.tsx
- Como testar manualmente: Dados → Segmentos → Novo (ex.: Atributo plano = pro) → CSV.
- Observações: ver D-061.

### 2026-10-19 18:59 — Tarefa 14.3 concluída
- O que foi feito: Entidade flag, publicação de <conta>.sdk.json, packages/sdk (isEnabled, getVariables, getVariation com exposição, track com conversões, recarga periódica, envio em lote), tela Testes → Feature flags (liga/desliga na lista, rollout, regras, variáveis, exemplo de SDK).
- Arquivos principais: packages/sdk/*, packages/shared/src/{entities,sdk-config}.ts, apps/api/src/publish.ts, apps/editor/src/pages/Flags.tsx
- Como testar manualmente: Testes → Feature flags → Nova → /cdn/demo.sdk.json.
- Observações: ver D-062.

### 2026-10-19 19:10 — Tarefa 14.4 concluída
- O que foi feito: Chaves de API (hash, papel, revogação), webhooks assinados (eventos e publicação, teste), GA4/GTM no snippet; tela Configurar → Integrações
- Arquivos principais: apps/api/src/{auth,webhooks}.ts, apps/api/src/routes/integrations.ts, packages/snippet/src/integrations.ts, apps/editor/src/pages/Integrations.tsx
- Como testar manualmente: Integrações: criar chave e chamar curl -H 'Authorization: Bearer <chave>' localhost:4000/experiments; webhook para webhook.site e Enviar teste; ligar GA4 e ver gtag no console do site
- Observações: Snippet 9,3 KB gzip. Retry de webhook fica para quando houver fila.

### 2026-10-19 19:17 — Tarefa 15.1 concluída
- O que foi feito: Painel geral com tráfego e variação vs período anterior, testes no ar com líder/SRM, frustração, scroll, formulários, engajamento, perfis e dispositivos
- Arquivos principais: apps/api/src/analytics/dashboard.ts, apps/api/src/routes/data.ts, apps/editor/src/pages/Dashboard.tsx
- Como testar manualmente: pnpm seed:data e abrir ?view=home; trocar período 7/30/90 dias; clicar num teste abre o relatório
- Observações: Uma leitura de eventos (até 50 mil) cobre os dois períodos.

### 2026-10-19 19:21 — Tarefa 15.2 concluída
- O que foi feito: Insights automáticos no painel: vencedor, SRM, frustração, campo de formulário com abandono, passo de funil, página pouco lida e variação que diverge por dispositivo
- Arquivos principais: apps/api/src/analytics/insights.ts, apps/editor/src/pages/Dashboard.tsx
- Como testar manualmente: Abrir ?view=home com dados do seed; clicar num achado abre a tela que o prova
- Observações: Limiares em LIMITS.

### 2026-10-19 19:31 — Tarefa 15.3 concluída
- O que foi feito: Propensão a converter: features compartilhadas snippet/API, regressão logística com teste separado (AUC, decis, pesos), modelo publicado na config, score no navegador para a regra de audiência; tela Insights → Preditivo
- Arquivos principais: packages/shared/src/predict.ts, apps/api/src/predict.ts, apps/api/src/routes/predictive.ts, packages/snippet/src/runtime.ts, apps/editor/src/pages/Predictive.tsx
- Como testar manualmente: pnpm seed:data; Insights → Preditivo, meta compra, Treinar; criar audiência Score ≥ valor sugerido
- Observações: Retreino junto com o job de hora em hora.

### 2026-10-19 19:39 — Tarefa 15.4 concluída
- O que foi feito: Ideias de teste com Claude (saída estruturada, fallback de recusa, validação) ou por regras sem chave; piloto automático (bandit + corta perdedoras + tudo para a vencedora); telas Testes → Otimização por IA e alocação em 3 modos
- Arquivos principais: apps/api/src/ai.ts, apps/api/src/routes/ai.ts, apps/api/src/bandit.ts, apps/editor/src/pages/Optimize.tsx, apps/editor/src/components/SettingsPanel.tsx
- Como testar manualmente: Sem chave: Otimização por IA → Gerar ideias (por regras). Com ANTHROPIC_API_KEY na API: idem, por Claude. Num teste: Configurações → Alocação → Piloto automático; Relatório → Rebalancear
- Observações: Fase 15 concluída.

### Resumo das Fases 14 e 15 — CDP, flags, integrações, reporting e IA
- CDP: perfis com resolução de identidade e cross-device, segmentos sobre o perfil unificado com exportação CSV, `GET /decide` para personalização cross-channel.
- Feature flags e experimentos server-side com `@abtest/sdk` (decisão local, mesmo hash do snippet).
- Integrações: chaves de API (hash, papel, revogação), webhooks assinados (eventos e publicação), GA4 e GTM pelo snippet.
- Painel geral com KPIs de todos os módulos e insights automáticos (vencedor, SRM, frustração, campo de formulário, passo de funil, scroll baixo, segmento divergente).
- Analytics preditivo: regressão logística treinada na API, publicada na config e avaliada no navegador (regra de audiência `score`).
- Otimização por IA: ideias de teste com Claude (`ANTHROPIC_API_KEY`) ou por regras; piloto automático (bandit + corta perdedoras + tudo para a vencedora).
- Robustez achada no E2E final: publicações simultâneas da mesma conta agora saem em fila (antes a mais lenta podia gravar config velha); testes E2E de pop-up/pesquisa isolados por URL e teste de audiência com pesos 0/100.

### Resumo final das fases 9–15
- Testes: Vitest em todos os workspaces + E2E Playwright 53/53 (três execuções seguidas sem falha). Snippet 9,6 KB gzip (< 10 KB).
- Pendências conhecidas (ver DECISOES): retry/fila de webhooks; fila de publicação vale só por processo/isolate; ideias com Claude dependem da chave no ambiente.


### 2026-10-19 21:44 — Robustez, menu lateral e IA grátis
- O que foi feito: menu lateral em sanfona (um grupo aberto por vez, o da tela atual; cabe sem rolar); ideias de teste com modelo grátis compatível com OpenAI (Gemini/Groq/OpenRouter/Ollama) além do Claude; testes automáticos de robustez na API (fuzz de todas as rotas do OpenAPI e dos dados de cada entidade/experimento) e na interface (todas as telas: campos com lixo, clique duplo em botões e janelas, XSS).
- Bugs achados e corrigidos: byte nulo em id/query/corpo derrubava o Postgres (500) → 400 na entrada; `/collect` com corpo `null` → 500; nomes só com espaços ou de 200 mil caracteres aceitos → trim + limite; clique duplo em Ativar/Ligar/GA4/Salvar mandava o envio duas vezes (criava segmento e integração duplicados) → `Button` e `Switch` travam enquanto a ação anterior não termina; Copiar sem permissão de área de transferência estourava erro → aviso.
- Arquivos principais: apps/api/src/fuzz.test.ts, e2e/tests/robustness.spec.ts, apps/editor/src/ui.tsx (usePending, useCopy), apps/editor/src/shell.tsx, apps/api/src/ai.ts
- Como testar manualmente: `pnpm --filter @abtest/api exec vitest run src/fuzz.test.ts`; `pnpm e2e` (robustez roda por último, projeto "robustez"; só ela: `pnpm --filter @abtest/e2e e2e --project robustez --no-deps`). IA grátis: ver docs/DEPLOY.md.
- Observações: E2E não reaproveita mais a API do `pnpm dev` (sujaria o banco de dev); pare o dev antes do `pnpm e2e`.

### 2026-10-20 01:30 — Dados de demonstração em produção
- O que foi feito: `pnpm seed:data` reescrito: 60 dias de tráfego com crescimento e fim de semana mais fraco, origens com UTM, três experimentos (home vence, produto inconclusivo, loja ganha no celular e perde no desktop), funis, pop-up de cupom, barra de frete, NPS pós-compra com comentários, recomendações, audiências, segmentos, flags e perfis cross-device. Rodado em produção na conta demo (somado aos rascunhos existentes).
- Arquivos principais: scripts/seed-data.ts
- Como testar manualmente: abrir o Painel em produção; local: `pnpm seed:data`. Produção: `API_URL=... SITE_URL=... EDITOR_ORIGIN=... SEED_PASSWORD=... pnpm seed:data`.
- Observações: cada evento grava 7 linhas no D1 (tabela + índices); 1500 visitantes ≈ 12,9 mil eventos ≈ 90 mil linhas, perto do limite grátis de 100 mil por dia. Rodar de novo soma tráfego (não duplica campanhas).

### 2026-10-20 02:30 — Carregamento sem dado velho, ideias guardadas, gravações
- O que foi feito: `useLoad` + esqueletos (`Skeleton`, `LoadingBlock`) em todas as telas: trocar seleção/filtro nunca mostra o dado anterior e respostas atrasadas são descartadas. Contagens da lista de campanhas por tipo. Menu lateral volta a rolar (barra fina, grupos recolhíveis lembrados, item ativo à vista). Ideias da IA geradas em segundo plano na API e guardadas na conta até serem executadas ou descartadas (GET/POST/PUT/DELETE /ai/ideas). Checkout do demo não põe dados na URL. Duas gravações reais no demo de produção.
- Arquivos principais: apps/editor/src/ui.tsx, apps/editor/src/shell.tsx, apps/api/src/routes/ai.ts, apps/editor/src/pages/Optimize.tsx, e2e/tests/funnels.spec.ts, e2e/tests/optimize.spec.ts
- Como testar manualmente: Funis com dois funis, trocar rápido; Otimização por IA → Gerar ideias, sair e voltar.
- Observações: no Worker grátis a geração tem orçamento de 27 s (limite do waitUntil); estourou, cai nas regras.

### 2026-10-20 — Comparação com a VWO e próximas fases
- "Conversion Rate Optimization.pdf" (pedido original das fases 9–15) está coberto. Parciais: Mobile (só web no celular, sem app nativo → 19.3) e Revenue Attribution (receita por variação, sem atribuição por canal → 17.6).
- O que a VWO tem e o app não (fontes de 2026, de terceiros; conferir em vwo.com): Copilot (variação por texto, resumos de gravação/heatmap/pesquisa), testes em app nativo, gestão de hipóteses, auditoria/aprovação/SSO/2FA/multi-conta, grupos mutuamente exclusivos, teste multipágina, integrações prontas (Shopify, WordPress, Segment, Mixpanel, Amplitude, CRMs), consentimento LGPD. Viraram as fases 16–19 do PLANO.md.

### Contexto para retomar (estado em 2026-10-20, atualizado às 15:26)
- **Plano concluído**: fases 0–19 feitas no código. Fases 16, 17, 18 e a 19.1 estão em produção (deploy de 12:33 e o seguinte da 19.1); **19.2, 19.3 e 19.4 não foram para produção**.
- Deploy pendente: `pnpm deploy:cf` (precisa `wrangler login`) aplica a migração D1 nova `0012_webhook_deliveries.sql` (no Postgres, drizzle `0012_secret_amphibian.sql`, aplicada sozinha no `createDb`). Exportar backup do D1 antes, como nas outras.
- Produção (Cloudflare, plano grátis): editor https://abtest-editor.hub-villa-deli.workers.dev, API https://abtest-api.hub-villa-deli.workers.dev, demo https://abtest-demo.hub-villa-deli.workers.dev. Conta demo com dados de demonstração (`pnpm seed:data`).
- IA: Gemini grátis (vars AI_BASE_URL/AI_MODEL/AI_REASONING no apps/api/wrangler.jsonc, chave no secret AI_API_KEY). A chave atual foi colada no chat: trocar por uma nova no AI Studio.
- Limites do plano grátis: CPU 10 ms por invocação (Painel estoura; ideias, CRM e exportação andam em passos), D1 100 mil linhas escritas/dia (cada evento = 7 linhas; webhooks só gravam falhas), KV 1.000 escritas/dia (exportação CSV não usa KV), 1 cron (de hora em hora) de 5, waitUntil ~30 s.
- Bloqueios em aberto (ver topo): CPU do Worker grátis no Painel/relatórios; snippet a 9 B do limite de 10 KB gzip (D-069); integrações da 19.1, SDKs da 19.2/19.3 e destinos da 19.4 sem validação com contas/aparelhos reais; SDKs não publicados.
- Pendências: E2E não pode rodar com `pnpm dev` ligado; SSO só configurado (D-073); sem serviço de e-mail.
- Testes: `pnpm test` (API com fuzz de todas as rotas, contra Postgres e D1), `pnpm e2e` (funcional + robustez de todas as telas).

### 2026-10-20 02:53 — "Failed to fetch" no Painel (produção)
- Causa: `GET /analytics/dashboard` gasta ~46 ms de CPU (lê e agrega os eventos do período atual + anterior); o plano grátis do Workers permite 10 ms. A Cloudflare encerra o Worker (`exceededCpu`, visto com `wrangler tail`) e responde 503 sem cabeçalho CORS, então o navegador só vê "Failed to fetch". Outras telas que leem muitos eventos podem cair no mesmo limite conforme o tráfego cresce.
- Feito: o editor troca o "Failed to fetch" cru por uma mensagem clara (apps/editor/src/api.ts). Repositório publicado em https://github.com/Gabriell-Braga/experimenta (remote `origin`).
- Correção de verdade (decisão humana, ver "Bloqueios / perguntas"): plano Workers Paid (US$ 5/mês, 30 s de CPU por requisição) ou agregados diários pré-calculados no D1 para os relatórios.

### 2026-10-20 03:03 — Tarefa 16.1 concluída (consentimento LGPD/GDPR)
- O que foi feito: modo "esperar consentimento" por conta (Configurar → Privacidade): até o aceite o snippet não grava cookies nem storage, não aplica testes, não carrega insights.js/engage.js e não envia eventos; comandos da fila esperam. `abq.push(['consent', true|false])` aceita/recusa a qualquer momento; recusar desliga o que estiver rodando (testes, coleta, gravação), apaga cookies e storage `_abt*` e vale nas próximas páginas (cookie `_abt_c`). Link `?abt_optout=1`. Leitura automática de OneTrust, Cookiebot e Google Consent Mode v2 com categoria configurável. Entidade `consent` na API vai para a config publicada só quando exigido.
- Arquivos principais: packages/snippet/src/consent.ts, packages/snippet/src/main.ts, packages/shared/src/entities.ts (ConsentSchema), packages/shared/src/config.ts, apps/api/src/publish.ts, apps/editor/src/pages/Privacy.tsx, e2e/tests/consent.spec.ts
- Como testar manualmente: Configurar → Privacidade → ligar "Esperar consentimento" → Salvar e publicar; abrir o site demo (nada muda, sem cookies `_abt`), no console `abq.push(['consent', true])` (teste aplicado), depois `abq.push(['consent', false])` (cookies somem, só `_abt_c=0`). `pnpm --filter @abtest/e2e e2e tests/consent.spec.ts`.
- Observações: snippet 10.182 B gzip (limite 10.240 B): sobra pouco; ver D-069 sobre o alvo es2020. Com espera de consentimento, a primeira página só recebe o teste depois do aceite (sem anti-flicker antes disso).

### 2026-10-20 03:18 — Tarefa 16.2 concluída (multi-conta, convites, conta nova)
- O que foi feito: `users` passa a ser a pessoa (login) e o papel fica por conta em `memberships` (migração leva o papel de cada usuário existente). O JWT carrega a conta ativa; o middleware carrega a pessoa como membro dessa conta, então todas as rotas seguem iguais e filtrando por account_id. Menu do usuário lista as contas (troca recarrega a página) e cria conta nova (quem cria vira owner, com o primeiro projeto). Configurar → Equipe: membros (papel, "publica JS", remover, sair da conta; a conta nunca fica sem owner) e convites por link de uso único (7 dias), que o owner copia e manda. O link abre a tela de aceite: quem já tem login confirma a senha; e-mail novo cria nome e senha. Login volta para a última conta usada (ou a padrão).
- Arquivos principais: apps/api/src/routes/team.ts, apps/api/src/repo.ts, apps/api/src/repo-d1.ts, apps/api/src/schema.ts, apps/api/drizzle/0007_optimal_mandroid.sql, apps/api/migrations-d1/0007_memberships.sql, apps/editor/src/pages/Team.tsx, apps/editor/src/pages/Invite.tsx, apps/editor/src/shell.tsx, e2e/tests/team.spec.ts
- Como testar manualmente: entrar como demo@abtest.dev → Configurar → Equipe → convidar um e-mail → abrir o link em janela anônima, criar o acesso → menu do usuário → Nova conta → trocar entre as contas pelo menu. `pnpm --filter @abtest/api exec vitest run src/routes/team.test.ts`; `pnpm --filter @abtest/e2e e2e tests/team.spec.ts`.
- Observações: sem serviço de e-mail, o convite não é enviado: o owner copia o link (D-070). Em produção, o próximo `pnpm deploy:cf` aplica a migração 0007 no D1. Sem cadastro público (só quem já tem login cria conta) e sem limite de contas por pessoa.

### 2026-10-20 03:29 — Tarefa 16.3 concluída (histórico de atividades)
- O que foi feito: tabela `activities` (pessoa, ação, tipo e nome do alvo copiados na linha) gravada por um middleware único (`audit.ts`) que observa as escritas bem sucedidas das rotas de configuração: testes (criar, editar, iniciar, pausar, arquivar, restaurar versão, duplicar, rebalancear, excluir), campanhas e demais entidades (status de pop-up/pesquisa também vira iniciar/pausar), publicação, projetos, configurações, chaves de API, convites e equipe (entrou pelo convite, mudou papel, removeu, saiu). Salvamentos seguidos do mesmo alvo pela mesma pessoa em 10 min viram uma linha. `GET /activities` com filtro por pessoa, tipo e alvo e paginação. Tela Configurar → Atividades (filtros na URL, "Carregar mais") e linha do tempo no relatório do experimento.
- Arquivos principais: apps/api/src/audit.ts, apps/api/src/routes/activities.ts, apps/api/src/repo.ts, apps/api/src/repo-d1.ts, apps/api/drizzle/0008_first_human_robot.sql, apps/api/migrations-d1/0008_activities.sql, apps/editor/src/pages/Activity.tsx, e2e/tests/activity.spec.ts
- Como testar manualmente: criar um teste, iniciar e pausar pela lista; abrir o relatório (card Atividades no fim) e Configurar → Atividades, filtrar por pessoa/tipo. `pnpm --filter @abtest/api exec vitest run src/audit.test.ts`; `pnpm --filter @abtest/e2e e2e tests/activity.spec.ts`.
- Observações: em produção, o próximo `pnpm deploy:cf` aplica a migração 0008 no D1. Ações automáticas (bandit de hora em hora, piloto automático) não entram, só o que uma pessoa ou chave de API fez. Sem expurgo de atividades antigas (D-071).

### 2026-10-20 04:28 — Tarefa 16.4 concluída (fluxo de aprovação de publicação)
- O que foi feito: opção por conta "exigir aprovação" (coluna `accounts.require_approval`, liga em Configurar → Aprovações, só owner). Ligada, quem não pode aprovar (editor sem "publica JS", chave de API) recebe 202 no `POST /publish` e vira um pedido (um pendente por pessoa; pedir de novo atualiza o recado); quem aprova (owner ou "publica JS") aprova = publica a configuração atual (os outros pendentes vão junto) ou recusa com comentário obrigatório. A checagem fica no publicador: sem aprovação, só republica o que já foi aprovado, então o rebalanceamento de hora em hora e o retreino preditivo continuam publicando pesos/modelo, mas nunca mudança pendente. Notificação: contador no item Aprovações do menu (pendentes para quem aprova; respostas não vistas para quem pediu), aviso em toda tela que publica e webhook `approval` (pending/approved/rejected). Pedido, aprovação e recusa entram no histórico de atividades.
- Arquivos principais: apps/api/src/routes/approvals.ts, apps/api/src/publish.ts, apps/api/src/app.ts, apps/api/src/audit.ts, apps/api/src/webhooks.ts, apps/api/drizzle/0009_past_scourge.sql, apps/api/migrations-d1/0009_require_approval.sql, apps/editor/src/pages/Approvals.tsx, apps/editor/src/shell.tsx, apps/editor/src/api.ts, e2e/tests/approvals.spec.ts
- Como testar manualmente: owner → Configurar → Aprovações → ligar; entrar como editor@abtest.dev, mudar algo em execução e Publicar (aviso "Enviado para aprovação"); owner vê o contador no menu, recusa com comentário ou aprova. `pnpm --filter @abtest/api exec vitest run src/routes/approvals.test.ts`; `pnpm --filter @abtest/e2e e2e tests/approvals.spec.ts`.
- Observações: em produção, o próximo `pnpm deploy:cf` aplica a migração 0009 no D1. Aprovar publica o estado do momento da aprovação (não um retrato do pedido); sem diff visual do que mudou (D-072). Exclusões silenciosas em listas (pop-up, pesquisa, flag) com aprovação ligada viram pedido sem aviso na hora (o contador mostra).

### 2026-10-20 04:50 — Tarefa 16.5 concluída (segurança de acesso: duas etapas, sessões, base de SSO)
- O que foi feito: login em duas etapas (TOTP, RFC 6238 com HMAC-SHA1 do Web Crypto) opcional por pessoa: configurar mostra a chave base32 e o link `otpauth://` (sem QR), ativar pede um código e devolve 10 códigos de recuperação (uma vez; só o hash fica). Com TOTP, o login devolve um desafio de 5 min e `POST /auth/login/totp` aceita o código do app (uma vez por passo, ±30 s) ou um de recuperação; 5 erros seguidos bloqueiam 15 min. Desativar pede senha + código; novos códigos pedem código. Convite para login com TOTP pede o código. Owner (com TOTP ligado) exige duas etapas na conta: quem não ativou só vê a tela de ativação (API responde 403 `totp_required` fora de `/me/*`, `/sessions*` e troca de conta); chave de API não é afetada. Sessões de login revogáveis: tabela `user_sessions`, o JWT carrega `sid` conferido a cada requisição; Configurar → Segurança lista as sessões (aparelho, IP, conta, atividade), encerra uma ou "sai de todos os outros"; "Sair" no menu encerra a sessão na API. Base de SSO: configuração OIDC/SAML por conta (entidade interna `sso`, segredo só escrita), ponto de extensão `SsoProvider` e fluxo start → IdP → callback → sessão (`#sso=` na URL do editor); nenhum protocolo implementado ainda (ver D-073). Ativar, desativar, novos códigos, encerrar sessões, exigência e SSO entram na auditoria.
- Arquivos principais: apps/api/src/totp.ts, apps/api/src/auth.ts, apps/api/src/routes/security.ts, apps/api/src/sso.ts, apps/api/src/routes/team.ts, apps/api/src/repo.ts, apps/api/src/repo-d1.ts, apps/api/src/schema.ts, apps/api/drizzle/0010_spotty_big_bertha.sql, apps/api/migrations-d1/0010_security.sql, apps/editor/src/pages/Security.tsx, apps/editor/src/pages/Login.tsx, e2e/tests/security.spec.ts
- Como testar manualmente: entrar como editor@abtest.dev → Configurar → Segurança → Configurar → adicionar a chave no app autenticador → código → guardar os códigos de recuperação; sair e entrar (pede o código). Em outra janela entrar de novo e, na primeira, "Sair de todos os outros". Como owner com TOTP: ligar "Exigir de todos os membros" e entrar como viewer (só a tela de ativação). `pnpm --filter @abtest/api exec vitest run src/totp.test.ts src/routes/security.test.ts`; `pnpm --filter @abtest/e2e e2e tests/security.spec.ts`.
- Observações: tokens emitidos antes desta versão (sem `sid`) deixam de valer: todos entram de novo uma vez. Em produção, o próximo `pnpm deploy:cf` aplica a migração 0010 no D1. Custo D1: +1 leitura por requisição autenticada e no máximo 1 escrita a cada 5 min por sessão. SSO só configura: falta implementar OIDC/SAML (D-073).

### 2026-10-20 05:05 — Tarefa 16.6 concluída (comentários e @menções)
- O que foi feito: tabela `comments` (alvo, nome do alvo, autor, texto, menções `[{ id, name }]` copiados na linha) nos dois bancos. Rotas `GET/POST /comments`, `DELETE /comments/:id` (quem escreveu ou owner) e `GET /comments/mentions`. Alvos: experimentos (todos os tipos de teste e campanha, no relatório), pop-ups (botão na lista, modal), pesquisas (relatório da pesquisa) e ideias da Otimização por IA (botão "Comentários" no cartão). Qualquer membro comenta, inclusive viewer; chave de API só lê. Menção: `@` abre a lista de membros (setas, Enter/Tab, clique); o servidor só aceita ids de membros da conta e grava o nome atual. Aviso: item "Menções" no menu com contador (padrão das Aprovações) e tela com links para o item comentado; webhook `mention`. Texto sempre renderizado como texto (menções só destacadas). Exclusão entra nas atividades do item.
- Arquivos principais: apps/api/src/routes/comments.ts, apps/api/src/repo.ts, apps/api/src/repo-d1.ts, apps/api/src/schema.ts, apps/api/drizzle/0011_aromatic_human_cannonball.sql, apps/api/migrations-d1/0011_comments.sql, apps/api/src/audit.ts, apps/editor/src/pages/Comments.tsx, apps/editor/src/shell.tsx, e2e/tests/comments.spec.ts
- Como testar manualmente: como demo@abtest.dev abrir o relatório de um teste, comentar com `@editor` e escolher "Editor Demo"; entrar como editor@abtest.dev (contador em Menções), abrir a menção. `pnpm --filter @abtest/api exec vitest run src/routes/comments.test.ts`; `pnpm --filter @abtest/e2e e2e tests/comments.spec.ts`.
- Observações: em produção, o próximo `pnpm deploy:cf` aplica a migração 0011 no D1. Sem edição de comentário nem e-mail (D-074). Comentários de item excluído ficam na tela Menções (o link leva a "não encontrado").

### Resumo da Fase 16 (confiança, governança e privacidade)
- Entregue: consentimento LGPD/GDPR no snippet com CMPs prontos (16.1), multi-conta com papel por conta, convites por link e conta nova (16.2), histórico de atividades por middleware (16.3), aprovação opcional de publicação (16.4), login em duas etapas, sessões revogáveis e base de SSO (16.5), comentários com @menções (16.6).
- Migrações novas no D1 (0007–0011) entram no próximo `pnpm deploy:cf`.
- Pendências da fase: SSO só configurado (falta OIDC/SAML, D-073); sem serviço de e-mail (convites copiados à mão, avisos só na tela e por webhook); snippet a 58 B do limite de 10 KB gzip (alvo es2020 libera ~440 B, D-069).

### 2026-10-20 05:18 — Tarefa 17.1 concluída (grupos mutuamente exclusivos)
- O que foi feito: entidade `group` (genérica, sem tabela nova nem migração): experimentos do grupo e a fatia de cada um (% do tráfego do grupo, soma até 100). A API valida (experimento existe na conta, não está em outro grupo, sem repetidos) e calcula a alocação em 100 fatias mexendo o mínimo na anterior (`allocateSlots`); ao publicar, cada experimento leva `group: { id, slots }` na config do site e no `sdk.json`. Snippet, SDK server-side e decisão do CDP usam a mesma regra (`inGroup` dentro de `chooseVariation`): fatia = `bucketOf(visitante, idDoGrupo) % 100`; fora da fatia não entra e a atribuição antiga é esquecida (não conta conversão). Tela Testes → Grupos exclusivos (barra de alocação, "Dividir igualmente", avisos de tráfego livre e de teste fora do ar, exclusão com confirmação) e etiqueta do grupo com a fatia na lista de experimentos. Criar/editar/excluir grupo entram nas atividades (regra genérica de entidades).
- Arquivos principais: packages/shared/src/entities.ts (GroupSchema, allocateSlots), packages/shared/src/experiment.ts, packages/snippet/src/bucket.ts, packages/snippet/src/runtime.ts, apps/api/src/routes/entities.ts, apps/api/src/publish.ts, apps/editor/src/pages/Groups.tsx, apps/editor/src/pages/Experiments.tsx, e2e/tests/groups.spec.ts
- Como testar manualmente: criar dois testes na mesma página com textos diferentes, iniciar; Testes → Grupos exclusivos → Novo grupo → adicionar os dois → Salvar e publicar; abrir o site demo em janelas anônimas: cada visitante vê só um dos testes, sempre o mesmo. `pnpm --filter @abtest/api exec vitest run src/routes/groups.test.ts`; `pnpm --filter @abtest/e2e e2e tests/groups.spec.ts`.
- Observações: snippet 10.236 B gzip (limite 10.240 B; coube sem mudar o alvo, ver "Bloqueios"). Tráfego efetivo de um teste no grupo = fatia × tráfego do próprio teste. Teste pausado mantém a fatia (fica sem teste) até sair do grupo (D-075).

### 2026-10-20 05:30 — Tarefa 17.2 concluída (teste multipágina / funil)
- O que foi feito: experimento ganha `pages` (funil: nome, URL aberta no editor e regra de URL) e cada operação ganha `page` (sem `page` = 1ª página, então testes antigos e operações feitas antes de virar funil continuam valendo). Sem migração: `pages` vai na coluna JSON `options` e `page` no JSON das operações, nos dois bancos. Ao publicar, `compileFunnel` troca as inclusões de URL da segmentação pelas regras das páginas (exclusões continuam) e grava a página explícita em toda operação; o snippet só acha a página atual (1ª regra que casa) e aplica as operações dela, mantendo a variação persistida do teste (mesma em todas as páginas); em SPA, trocar de página do funil reaplica. Editor: "transformar em multipágina" em Configurações (começa pela página aberta), barra "Funil" com as páginas (contagem de alterações, clicar abre a página no iframe), página fora do funil fica só em navegar com "Adicionar esta página ao funil"; lista de alterações, painel de propriedades e o agent recebem só as operações da página aberta; renomear/mudar regra/remover página em Configurações (remover leva as alterações dela; remover a última volta a página única com a regra dela). Exposição: o snippet emite em cada página do funil e o relatório já conta o visitante na 1ª exposição (1ª página do funil que ele vê).
- Arquivos principais: packages/shared/src/{experiment,operations}.ts, packages/snippet/src/{runtime,qa}.ts, apps/api/src/publish.ts, apps/editor/src/{store.ts,EditorView.tsx,components/SettingsPanel.tsx}, e2e/tests/multipage.spec.ts
- Como testar manualmente: abrir um teste no editor, Configurações → "transformar em multipágina", alterar o título da home; Navegar → "Comprar agora" → "Adicionar esta página ao funil" → Editar → alterar o título do produto; salvar, iniciar e publicar; no site demo (janela anônima) a home e o produto mostram as alterações da mesma variação. `pnpm --filter @abtest/e2e e2e tests/multipage.spec.ts`.
- Observações: snippet 10.192 B gzip (+28 B do funil, −72 B trocando o SVG do botão fechar do selo de QA por "✕"); alvo es2019 mantido. CSS/JS custom da variação valem em todas as páginas do funil (D-076).

### 2026-10-20 05:47 — Tarefa 17.3 concluída (link de pré-visualização)
- O que foi feito: botão "Link de pré-visualização" no editor (escolhe variação e validade de 1 h, 24 h, 7 dias ou 30 dias; salva antes se houver alteração; mostra o link uma vez com "Copiar"; lista os links ativos com "Revogar"). A API gera o token `<id>.<segredo>` (só o hash fica guardado, entidade `preview` fora das rotas genéricas, sem migração) e serve em `GET /preview/:conta/:token` o RASCUNHO do experimento compilado como na publicação (funil incluído), só com a variação do link, sem tráfego/audiências/grupo e com segmentação só de URL; customJS só se quem criou pode publicar JS. O snippet só detecta `?abt_preview=` (guardado na sessão, `off` sai) e carrega `preview.js` sob demanda, que esconde a página até 3 s, busca o rascunho, tira o token da URL, aplica com o runtime normal (sem coleta) e mostra o selo "Pré-visualização (rascunho)"; link inválido/expirado/revogado mostra aviso e sai do modo. Criar e revogar entram no histórico de atividades do experimento.
- Arquivos principais: apps/api/src/routes/previews.ts, apps/api/src/audit.ts, packages/snippet/src/{preview,qa,main,editor}.ts, packages/snippet/build.mjs, apps/editor/src/components/PreviewLinks.tsx, apps/editor/src/components/TopBar.tsx, e2e/tests/preview-link.spec.ts
- Como testar manualmente: abrir um teste no editor, alterar o título, "Link de pré-visualização" → Criar link; abrir o link numa janela anônima (vê a alteração sem publicar, navega pelo site mantendo o modo); Revogar e recarregar a janela (volta ao original com aviso). `pnpm --filter @abtest/api exec vitest run src/routes/previews.test.ts`; `pnpm --filter @abtest/e2e e2e tests/preview-link.spec.ts`.
- Observações: snippet 10.233 B gzip (+41 B; para caber, `sessionParam` passou a servir QA, edição e pré-visualização: chave do QA na sessão virou `_ab_force`); preview.js 7,7 KB gzip só para quem abre o link. Alvo es2019 mantido. Link expirado é coberto no teste da API (o E2E cobre revogado e token adulterado). D-077.

### 2026-10-20 05:57 — Tarefa 17.4 concluída (agendamento de iniciar/pausar)
- O que foi feito: agendamento de "iniciar" ou "pausar" em data/hora para qualquer experimento ou campanha (todos os tipos, inclusive server-side). Entidade interna `schedule` (sem tabela nem migração, fora das rotas genéricas) com experimento, ação, data em UTC e quem agendou; rotas `GET /schedules` (conta ou `?experimentId=`), `POST/PUT/DELETE /experiments/:id/schedules[/:sid]` (editor; data no futuro e até 1 ano; até 10 por teste; arquivado não agenda). Execução no job de hora em hora que já existia (`hourlyJobs`: cron único do Worker e `setInterval` do Node; nenhum cron novo): muda o status (nova versão com o autor do agendamento), apaga o agendamento, publica uma vez por conta e dispara o webhook `publish`. Aprovação (D-072): vale como aprovado se todos que agendaram aquela rodada ainda podem aprovar; senão a conta com aprovação recebe um pedido de "Agendamento" com o recado do que mudou (webhook `approval`). Atividades: criar/editar/cancelar com a pessoa; a execução como "Agendamento" (detalhe "agendado por Fulano · publicado na versão N"/"aguardando aprovação"). Editor: modal com ação + data/hora no fuso do navegador (passo de 1 h, aviso "até 1 h depois" e do fuso), lista com Editar/Cancelar; abre pelo menu da linha ("Agendar…"), pela etiqueta na lista, pelo botão na barra do editor (mostra o próximo) e na página server-side.
- Arquivos principais: apps/api/src/routes/schedules.ts, apps/api/src/bandit.ts, apps/api/src/audit.ts, apps/api/src/app.ts, apps/editor/src/components/Schedules.tsx, apps/editor/src/pages/Experiments.tsx, apps/editor/src/components/TopBar.tsx, apps/editor/src/pages/Activity.tsx, e2e/tests/schedule.spec.ts
- Como testar manualmente: Testes → menu "…" de um teste pausado → Agendar… → Iniciar na próxima hora; a etiqueta aparece na lista e no editor. No Node o job roda 1 h depois de a API subir e depois a cada hora (a execução com relógio controlado está no teste da API). `pnpm --filter @abtest/api exec vitest run src/routes/schedules.test.ts`; `pnpm --filter @abtest/e2e e2e tests/schedule.spec.ts`.
- Observações: precisão de hora em hora (cron `0 * * * *`; no Node o intervalo conta a partir de quando a API subiu). Editor aberto com o teste desde antes da execução pode sobrescrever o status ao salvar (mesmo caso dos pesos do bandit). Pop-ups e pesquisas não têm agendamento (D-078).

### 2026-10-20 06:12 — Tarefa 17.5 concluída (teste sequencial, CUPED e metas de guarda)
- O que foi feito: três opções por experimento em Configurações → "Estatística do relatório" (todas desligadas por padrão; experimentos existentes têm os mesmos números). **Teste sequencial** (mSPRT com mistura normal): p "sempre válido" e intervalo da melhoria que podem ser olhados a qualquer momento; com ele ligado, vencedora/perdedora exigem p < 5% (a chance bayesiana continua na tela e decide só o "liderando"). **CUPED**: covariável = páginas vistas pelo visitante nos 30 dias antes da 1ª exposição ao teste (até 5 s antes dela); novo visitante = 0; o relatório mostra a redução de variância obtida e usa o estimador ajustado no intervalo, melhoria, chances e p (a taxa exibida continua a observada); vale para taxa e receita por visitante. **Metas de guarda**: caixa "guarda" nas metas secundárias; variação "perdendo" numa delas (taxa ou receita) gera alerta no relatório, etiqueta "guarda" na linha, não pode ser vencedora na primária (vira "liderando"), sai do ar no piloto automático e vira achado crítico nos insights automáticos. As opções ficam na coluna `options` (sem migração) e não vão para a config publicada.
- Arquivos principais: packages/shared/src/{stats,experiment}.ts, apps/api/src/analytics/{report,insights}.ts, apps/api/src/routes/report.ts, apps/api/src/{bandit,publish}.ts, apps/editor/src/pages/Report.tsx, apps/editor/src/components/SettingsPanel.tsx, e2e/tests/{report,publish-flow}.spec.ts
- Como testar manualmente: no editor de um teste, Configurações → marcar "Teste sequencial", "CUPED" e "guarda" numa meta secundária; salvar; abrir o relatório (coluna "p sempre válido", nota do CUPED com a redução, alerta se a variação piorar a meta de guarda). `pnpm --filter @abtest/shared exec vitest run src/stats.test.ts` (simulação A/A com 20 olhadas); `pnpm --filter @abtest/api exec vitest run src/routes/report.test.ts`; `pnpm --filter @abtest/e2e e2e tests/report.spec.ts`.
- Observações: simulação (400 testes A/A, 20 olhadas de 500 por braço, semente fixa): falso positivo 0,5% com o sequencial vs 25,5% espiando o p-valor comum; poder com +20% de efeito 93% (vs 99,5%). CUPED custa uma consulta a mais (páginas vistas e exposições dos visitantes do relatório desde 30 dias antes do período) e O(n) de CPU, só no relatório com a opção ligada; o bandit/piloto automático e os insights não usam CUPED. Snippet inalterado (10.233 B). D-079.

### 2026-10-20 06:23 — Tarefa 17.6 concluída (receita por canal)
- O que foi feito: atribuição de conversões e receita por canal, origem e campanha, no primeiro toque e no último toque não direto, derivada só do que já é coletado (URL da página vista com UTMs/ids de clique e `referrer`); snippet inalterado. Canais: direto, busca orgânica, mídia paga, redes sociais, e-mail, referência e outras campanhas (UTM sem meio reconhecido). Toque = 1ª página de cada visita (sessão) ou página no meio da visita com UTM/id de clique; janela de 30 dias. Duas rotas próprias (fora do `/analytics/dashboard`, por causa da CPU do Worker): `GET /analytics/attribution` (conversão = eventos customizados com valor, ou um evento pelo nome) e `GET /experiments/:id/attribution` (conversões de uma meta, padrão a primária, por variação). Editor: cartão "Receita por canal" no Painel (carrega à parte, escolhe o evento) e cartão no relatório do experimento carregado sob demanda ("Ver por canal"), com modelo (último/primeiro toque) e agrupamento (canal/origem/campanha), conversões, receita e % da receita. `pnpm seed:data` agora gera visitas de volta por outros canais (primeiro e último toque diferentes).
- Arquivos principais: apps/api/src/analytics/attribution.ts, apps/api/src/routes/{data,report}.ts, apps/editor/src/components/Attribution.tsx, apps/editor/src/pages/{Dashboard,Report}.tsx, apps/editor/src/api.ts, scripts/seed-data.ts, e2e/tests/attribution.spec.ts
- Como testar manualmente: `pnpm seed:data`; Painel → "Receita por canal" (alternar Primeiro/Último toque e Canal/Origem/Campanha); relatório de um teste → "Ver por canal". `pnpm --filter @abtest/api exec vitest run src/analytics/attribution.test.ts src/routes/attribution.test.ts`; `pnpm --filter @abtest/e2e e2e tests/attribution.spec.ts`.
- Observações: sem migração nem consulta nova no repositório (usa `listEvents`). Custo: uma leitura dos eventos do período + páginas vistas dos visitantes que converteram desde 30 dias antes (por id até 400 visitantes; acima, todas as páginas do intervalo); agregação O(n). O filtro de dispositivo do relatório não se aplica ao cartão por canal. D-080.

### Resumo da Fase 17 (experimentação avançada)
- Entregue: grupos mutuamente exclusivos (17.1), teste multipágina/funil (17.2), link de pré-visualização do rascunho (17.3), agendamento de iniciar/pausar (17.4), teste sequencial, CUPED e metas de guarda (17.5) e receita por canal com primeiro/último toque (17.6).
- Nenhuma migração nova no D1 na fase (tudo em colunas JSON/entidades existentes).
- Pendências da fase: snippet a 7 B do limite (D-069 continua aberto); CPU do Worker grátis no Painel (ver "Bloqueios"; a receita por canal já tem rota própria); entidades (pop-ups/pesquisas) sem agendamento; atribuição sem modelos fracionados (linear, decaimento) nem janela configurável.

### 2026-10-20 06:37 — Tarefa 18.1 concluída (variação por texto com IA)
- O que foi feito: aba "IA" no painel do editor: o usuário descreve a variação ("deixe o botão verde e troque o título por X"), o agent resume o DOM visível da página no iframe (até 200 elementos/60 mil caracteres, cada um com `ref` curto, tag, texto, alguns atributos e estilos; seletores e impressão digital ficam no app), o app manda pedido + resumo para `POST /ai/variation` (editor+) e o modelo (Claude com saída estruturada, ou o modelo compatível com OpenAI com JSON validado, o mesmo provedor das ideias) devolve alterações que citam os elementos só pelo `ref`. A API valida tudo (ref existe no resumo, só texto, estilo, alguns atributos, esconder, trocar imagem e mover; CSS sem `url()`/`!important`/escape de declaração; URLs só do pedido ou da página) e descarta o resto. O editor troca `ref` pelo alvo do agent, aplica no iframe como pré-visualização (fora da variação, com a lista das mudanças e quantas foram ignoradas) e só em "Aplicar" adiciona à variação como um passo único do desfazer. Sem chave de IA, mensagem clara (409); provedor falhando, 502 com o motivo.
- Arquivos principais: packages/shared/src/ai-variation.ts, packages/shared/src/rpc.ts (`pageSummary`), packages/agent/src/summary.ts, apps/api/src/ai-variation.ts, apps/api/src/ai.ts (`compatJson`), apps/api/src/routes/ai.ts, apps/editor/src/components/AiPanel.tsx, apps/editor/src/EditorView.tsx, apps/editor/src/store.ts (`addOperations`), e2e/tests/ai-variation.spec.ts
- Como testar manualmente: com ANTHROPIC_API_KEY (ou AI_BASE_URL/AI_MODEL) na API, abrir um teste no editor → aba IA → "Deixe o botão Comprar agora verde e troque o título por Corra mais leve" → Gerar alterações → ver no site → Aplicar → Ctrl+Z desfaz as duas. `pnpm --filter @abtest/api exec vitest run src/ai-variation.test.ts`; `pnpm --filter @abtest/e2e e2e tests/ai-variation.spec.ts` (provedor falso por rota interceptada).
- Observações: snippet inalterado. Gerar não entra no histórico de atividades (como as ideias; o que vale é salvar o experimento, que já é auditado). Chamada síncrona (sem segundo plano): no Worker grátis conta só o tempo de CPU, não a espera do modelo. D-081.

### 2026-10-20 10:42 — Tarefa 18.2 concluída (ideia → teste em um clique)
- O que foi feito: "Criar teste" da ideia chama `POST /ai/ideas/:id/experiment` (editor+), que cria o teste A/B em rascunho com o nome da ideia, a página (caminho ou URL do próprio site vira a página do editor e a regra de URL; texto solto abre a home e vale no site todo), a hipótese (campo novo `hypothesis` do experimento, na coluna JSON `options`, editável em Configurações) e a meta (reaproveita a meta de outro teste da conta cujo nome está no texto da ideia; senão cria um evento customizado com o nome do texto), marca a ideia como executada com o link (`experimentId`, botão "Abrir teste") e entra no histórico de atividades. Idempotente: id do teste derivado da ideia, repetir devolve o mesmo teste, e o botão não pede duas vezes. O editor do teste recém-criado abre na aba IA com a mudança da ideia no pedido: com IA configurada gera sozinho assim que o site conecta e mostra a pré-visualização (aplicar ou descartar, nada entra sem aceite); sem IA, deixa a mudança como sugestão e avisa.
- Arquivos principais: apps/api/src/routes/ai.ts (`ideaPage`, `ideaGoal`, `ideaExperiment` e a rota), apps/api/src/audit.ts, packages/shared/src/experiment.ts, apps/editor/src/pages/Optimize.tsx, apps/editor/src/components/{AiPanel,SettingsPanel}.tsx, apps/editor/src/EditorView.tsx, e2e/tests/idea-to-test.spec.ts
- Como testar manualmente: Otimização por IA → Gerar ideias → "Criar teste" numa ideia: abre o editor na página da ideia, aba IA com a mudança (com chave de IA, a pré-visualização aparece sozinha); Configurações mostra nome, hipótese e meta; voltar às ideias: a ideia está em "Executadas" com "Abrir teste". `pnpm --filter @abtest/api exec vitest run src/ai.test.ts`; `pnpm --filter @abtest/e2e e2e tests/idea-to-test.spec.ts`.
- Observações: sem migração (hipótese em `options`, vínculo no JSON das ideias); a hipótese não vai para o site (removida na publicação e no link de pré-visualização). A sugestão para o editor fica no sessionStorage (só a primeira abertura do teste gera). Snippet inalterado. D-082.

### 2026-10-20 10:58 — Tarefa 18.3 concluída (backlog de hipóteses)
- O que foi feito: a tela Otimização por IA virou o backlog de hipóteses, um quadro em quatro colunas (Ideias → Priorizadas → Em teste → Concluídas) sobre as mesmas ideias de antes (sem entidade nova). Ideias manuais ("Nova ideia": título, hipótese, mudança, página, meta; editar em Detalhes), geradas pela IA caem em "Ideias". Pontuação ICE (impacto, confiança, facilidade 1–10; score = média, uma casa) no modal "Priorizar", com sugestão a partir das etiquetas da IA; priorizar move de "Ideias" para "Priorizadas"; cada coluna ordena pelo maior ICE. Mover pelo menu "Mover…" do cartão (teclado) ou arrastando (HTML5 nativo). "Em teste" = teste ligado: "Criar teste" (18.2) ou "Ligar a teste" existente; com teste ligado a coluna segue o status dele (arquivado = concluída) e só "Concluídas" pode ser escolhida à mão; "Desligar teste" volta para "Priorizadas". Concluída com teste mostra o resultado (vencedora/perdedora/inconclusivo, variação, lift e visitantes) resumido do relatório da meta primária, calculado sob demanda por cartão e guardado quando o teste está arquivado. Criar, editar, priorizar, mover, ligar/desligar, descartar e limpar entram no histórico de atividades.
- Arquivos principais: packages/shared/src/ideas.ts, apps/api/src/routes/ai.ts (`migrate`, `effectiveStage`, `ideaResult`, rotas `POST /ai/ideas/manual`, `PUT /ai/ideas/:id`, `GET /ai/ideas/:id/result`), apps/api/src/routes/report.ts (`loadReport` extraído), apps/api/src/audit.ts, apps/editor/src/pages/{Optimize,Activity}.tsx, apps/editor/src/api.ts, e2e/tests/backlog.spec.ts
- Como testar manualmente: Otimização por IA → "Nova ideia" → "Priorizar" (ICE) → mover pelo menu ou arrastando → Detalhes → "Ligar a teste" → arquivar o teste → a ideia vai para Concluídas com o resultado; Atividades mostra "priorizou/moveu/ligou a ideia…". `pnpm --filter @abtest/api exec vitest run src/ai.test.ts -t backlog`; `pnpm --filter @abtest/e2e e2e tests/backlog.spec.ts`.
- Observações: sem migração de banco (ideias continuam numa entidade JSON por conta; ideias salvas antes viram colunas na leitura: executada com teste = em teste, sem teste = concluída). O GET do quadro faz só duas consultas leves a mais quando há ideia ligada (lista de testes e resultados guardados) e nunca calcula relatório. Snippet inalterado. D-083.

### 2026-10-20 11:19 — Tarefa 18.4 concluída (resumo por IA de gravação, mapa de calor e pesquisa)
- O que foi feito: botão "Resumir com IA" no player de gravação (coluna da linha do tempo), no visualizador de mapa de calor (abaixo do painel) e no relatório da pesquisa (cartão "Respostas abertas: temas e sentimento"). Uma rota `POST /ai/summary` (`kind` = recording | heatmap | survey) monta uma entrada compacta e agregada, sem PII, e pede saída estruturada (Claude) ou JSON (modelo compatível com OpenAI) validada com zod. **Gravação**: linha do tempo de alto nível (páginas só com o caminho e o título, cliques com o nome do elemento lido do DOM do rrweb, cliques de raiva/sem resposta, formulários com campos preenchidos/onde parou/correções, conversões e eventos; repetições juntadas, até 120 linhas) → objetivo provável, passos, onde travou e sinais de frustração. **Mapa de calor**: 15 elementos mais clicados (com o texto lido pelo agent na página real, RPC novo `heatmapContext`), alcance do scroll a 25/50/75/100%, frustração por elemento e clicáveis visíveis sem clique → o que chama atenção, o que é ignorado e sugestões de teste. **Pesquisa**: respostas abertas (última de cada visitante, as 150 mais recentes, cada uma com a nota NPS/CSAT da mesma pessoa) → temas com contagem, sentimento e exemplos, sentimento geral e visão geral. E-mails e números de 8+ dígitos viram `[e-mail]`/`[número]` em tudo que vem do site ou do visitante (e de novo na resposta do modelo); dados delimitados em `<dados>`. Cache numa entidade por alvo (impressão digital da entrada): mesmos dados = sem chamar o modelo; dado novo há menos de 1 h devolve o guardado com "Há dados novos" e "Atualizar"; vale 7 dias; até 50 por conta. Sem IA: a pesquisa cai num resumo por palavras-chave (temas = palavras mais frequentes, sentimento por palavras-chave e nota); gravação e mapa avisam o que configurar (409). Quem só lê vê o resumo guardado, mas não gera.
- Arquivos principais: packages/shared/src/ai-summary.ts, packages/shared/src/rpc.ts (`heatmapContext`), packages/agent/src/summary.ts, apps/api/src/ai-summary.ts, apps/api/src/routes/ai-summary.ts, apps/editor/src/components/AiSummary.tsx, apps/editor/src/pages/{Recordings,Heatmaps,Surveys}.tsx, e2e/tests/ai-summary.spec.ts
- Como testar manualmente: com ANTHROPIC_API_KEY (ou AI_BASE_URL/AI_MODEL) na API, abrir uma gravação → "Resumir com IA"; Mapas de calor → uma página → "Resumir com IA"; Pesquisas → relatório de uma pesquisa com pergunta aberta → "Resumir com IA" (sem chave, sai o resumo por palavras-chave). Clicar de novo não chama o modelo (cache). `pnpm --filter @abtest/api exec vitest run src/ai-summary.test.ts`; `pnpm --filter @abtest/e2e e2e tests/ai-summary.spec.ts` (pesquisa por regras de verdade; IA falsa por rota interceptada nas três telas).
- Observações: sem migração (cache em entidade genérica `ai-summary`). Chamada síncrona como a 18.1 (no Worker conta a CPU, não a espera do modelo; nada em `waitUntil`). A gravação lê os blocos do rrweb como o player já lê (mesmo custo de CPU do GET da gravação). Erros de JavaScript do site não são coletados, então não entram no resumo. Snippet inalterado. D-084.

### 2026-10-20 11:35 — Tarefa 18.5 concluída (assistente de relatório)
- O que foi feito: cartão "Assistente de relatório" no relatório do experimento, botão "Explicar resultado". Reaproveita a rota e o cache da 18.4 (`POST /ai/summary`, `kind: 'report'`): a tela manda de volta os números do relatório que já mostra (a API não recalcula a estatística) e a API confere contra o experimento e entre si (variações e metas na ordem dele, conversões ≤ visitantes, taxa = conversões/visitantes, totais, controle com veredito "base"; adulterado = 409). A entrada da IA tem os números já formatados (taxa, intervalo, melhoria, chance de vencer, p ou p sempre válido, veredito, conversões a cada 1.000 visitantes, receita por visitante), SRM, metas de guarda violadas, metas secundárias, dias com dados, amostra necessária e dias restantes, e a hipótese do teste (18.2). **Próximo passo, confiança e ressalvas saem de regras** sobre o veredito (SRM → investigar; vencedora → implementar a de maior melhoria; todas perdendo ou piorando meta de guarda → parar e iterar; amostra atingida sem decisão → testar ideia mais ousada; senão continuar rodando N dias); o modelo só escreve resumo, o que significa para o negócio, as ressalvas, o texto do próximo passo e a ideia. Resposta da IA que cita número fora da entrada é rejeitada e cai na explicação por regras (com aviso). Sem chave de IA (e para quem só lê sem explicação guardada), explicação por regras, sempre disponível. Botão de ação: "Abrir <variação> no editor" (implementar) ou "Criar ideia no backlog" (parar e iterar / testar ideia; cria a ideia manual da 18.3 com página e meta do teste).
- Arquivos principais: packages/shared/src/ai-summary.ts (`ReportSummarySchema`, `ReportNumbersSchema`), apps/api/src/ai-report.ts, apps/api/src/pii.ts (máscara de PII saiu de ai-summary.ts para evitar import circular), apps/api/src/ai-summary.ts, apps/api/src/routes/ai-summary.ts, apps/editor/src/components/AiSummary.tsx, apps/editor/src/pages/Report.tsx, e2e/tests/report-assistant.spec.ts
- Como testar manualmente: abrir o relatório de um teste com visitantes → "Explicar resultado" (sem chave: "Por regras"; com ANTHROPIC_API_KEY ou AI_BASE_URL/AI_MODEL: texto da IA, guardado até os números mudarem) → num teste perdedor, "Criar ideia no backlog" e conferir em Otimização por IA. `pnpm --filter @abtest/api exec vitest run src/ai-report.test.ts`; `pnpm --filter @abtest/e2e e2e tests/report-assistant.spec.ts` (regras de verdade; IA falsa por rota interceptada).
- Observações: sem migração (cache na entidade `ai-summary`, chave `report:<teste>|<dias>|<dispositivo>`). CPU da rota: validar o JSON do relatório e uma leitura do experimento; nada de Monte Carlo. Números mudam a cada visitante, então dentro de 1 h a explicação guardada volta marcada "Há dados novos" (como na 18.4). Snippet inalterado. D-085.

### 2026-10-20 11:51 — Tarefa 18.6 concluída (geração de ideias em passos)
- O que foi feito: a geração de ideias deixou de rodar inteira em `waitUntil` (orçamento de 27 s). Agora é uma máquina de estados persistida numa entidade própria (`ai-ideas-job`, uma por conta, separada das ideias para o quadro continuar editável): `POST /ai/ideas` só cria a geração (passo "painel"); a tela chama `POST /ai/ideas/step` a cada 1,5 s enquanto o status é "running", e cada chamada faz **um** passo numa requisição própria: painel do período (guarda a entrada compacta do modelo e as ideias por regras) → modelo (Claude 60 s, compatível 25 s) → pronto. Cada passo pega a vez por troca atômica (`swapEntity`, nova nos dois repositórios: grava só se `updated_at` não mudou), então duas abas não calculam nem chamam o modelo duas vezes. Passo que morre no meio (CPU do Worker grátis, deploy) é percebido quando a vez vence: o painel tenta 2 vezes e depois segue com a IA recebendo só a lista de testes (aviso na tela); modelo morto ou com erro cai nas regras já guardadas, com o motivo. Sem IA, termina no passo do painel; sem painel e sem IA, erro claro. Geração parada há 10 min (ninguém com a tela aberta) vira erro e "Gerar" começa outra. O editor mostra a etapa atual ("Calculando o painel do período…", "A IA está escrevendo as ideias…") e, no fim, o motivo de ter caído nas regras.
- Arquivos principais: apps/api/src/routes/ai.ts (`advance`, `readJob`, rota `/ai/ideas/step`), apps/api/src/ai.ts (modelo recebe a entrada pronta, timeout do Claude), apps/api/src/repo.ts e repo-d1.ts (`swapEntity`), apps/editor/src/pages/Optimize.tsx, apps/editor/src/api.ts, apps/api/src/ai.test.ts, apps/api/src/repo.test.ts, apps/api/src/fuzz.test.ts, e2e/tests/optimize.spec.ts, e2e/tests/idea-to-test.spec.ts
- Como testar manualmente: Otimização por IA → Gerar ideias: aparece "Calculando o painel…", depois (com IA) "A IA está escrevendo…" e "Ideias prontas". Sair no meio e voltar: continua de onde parou. `pnpm --filter @abtest/api exec vitest run src/ai.test.ts` (passos, falha do painel e do modelo, invocação morta, concorrência, expiração).
- Observações: sem migração (entidade nova na tabela `entities`). Qualquer papel avança uma geração que um editor iniciou (viewer não inicia). O estado de gerações antigas, guardado dentro da entidade das ideias, é ignorado (a linha "Última geração" some até a próxima). Snippet inalterado. D-086.

### Resumo da Fase 18 (IA no estilo Copilot)
- Entregue: variação por texto com IA e pré-visualização (18.1), ideia → teste em um clique (18.2), backlog de hipóteses com ICE (18.3), resumos por IA de gravação, mapa de calor e pesquisa (18.4), assistente de relatório (18.5) e geração de ideias em passos que sobrevive ao Worker grátis (18.6).
- Nenhuma migração nova no D1 na fase (tudo em entidades/colunas JSON); o deploy pendente continua sendo o das migrações 0007–0011 da Fase 16, com novo login.
- Pendências da fase: CPU do Worker grátis ainda derruba o Painel e pode derrubar relatórios grandes (a geração de ideias contorna seguindo sem painel); ler-modificar-gravar sem trava na entidade das ideias (D-083); máscara de PII por regex (D-084).

### 2026-10-20 12:14 — Correção: E2E instável na suíte completa (preview-link, ECONNRESET)
- Causa: preview.js apagava o token da sessão quando o `fetch` do rascunho era abortado pela navegação (goBack antes da resposta com a API carregada); a página seguinte carregava sem pré-visualização. Agora só resposta não-2xx da API encerra o link (teste em packages/snippet/src/preview.test.ts). Também: keep-alive da API em 65 s (ECONNRESET em POST de login nos testes) e fuzz de robustez pula campo que sumiu num re-render. D-087.


### 2026-10-20 12:29 — Mensagens de limite do plano grátis e deploy
- O que foi feito: editor separa limite do servidor grátis (CPU ou cota diária, aviso âmbar) de erro real e de falta de conexão; "Tentar de novo" em toda tela que falha ao carregar; API responde 503 `plan_limit` para cota do D1/KV (D-088).
- Arquivos principais: apps/editor/src/api.ts, apps/editor/src/ui.tsx, apps/api/src/app.ts, e2e/tests/limits.spec.ts
- Como testar manualmente: em produção, Painel com 90 dias (estoura CPU) mostra o aviso âmbar; local: `pnpm --filter @abtest/e2e e2e tests/limits.spec.ts`.
- Deploy feito (2026-10-20 12:33): `pnpm deploy:cf` com as migrações D1 0007–0011 (3 usuários → 3 vínculos, 1 owner). Backup do D1 exportado antes. Todos precisam entrar de novo uma vez (sessões novas da 16.5).

### 2026-10-20 12:57 — Tarefa 19.1 concluída (integrações prontas)
- O que foi feito: **Segment, Mixpanel e Amplitude** no navegador (como GA4/GTM: usam o `analytics`/`mixpanel`/`amplitude` que o site já tem, nada é carregado por nós): exposição (`Experiment Viewed` no Segment/Amplitude, `$experiment_started` com "Experiment name"/"Variant name" no Mixpanel) e, opcional, conversão (`Experiment Converted` com meta e valor), nomes dos eventos editáveis. O adapter do snippet virou um despacho genérico: a publicação compila as integrações ligadas numa lista `[global, exposição, conversão, chaves]` e o runtime só chama `gtag`/`dataLayer.push`/`window[global].track` (configs antigas `{ ga4, gtm }` são convertidas ao recompilar). **Shopify**: código para `theme.liquid` (snippet, cliente logado identificado com e-mail, produto visto) e pixel personalizado do checkout (Eventos do cliente) que lê `_abt_vid`/`_abt_a` do domínio da loja, busca a config publicada e manda a compra como evento `purchase` com valor e como conversão das metas "evento customizado purchase" (ids por pedido, sem duplicar). **WordPress**: plugin de um arquivo (`integrations/wordpress/experimenta/experimenta.php`: URL do script, posição no `<head>`, identificar usuário logado, compra do WooCommerce como `purchase`), baixado em .zip pelo editor já com o script da conta. **HubSpot e Salesforce**: perfis do CDP com e-mail (atributo `email` ou usuário identificado por e-mail) vão por upsert (HubSpot CRM v3 `contacts/batch/upsert` por `email`; Salesforce client credentials + `composite/sobjects/<objeto>/<id externo>`), com mapa de campos (segmentos, testes, sessões, conversões, receita, datas, atributos do site), em lotes de 100 a partir de um cursor (só quem mudou desde a última vez), no job de hora em hora (até 10 lotes) e no botão "Sincronizar agora" (um lote por requisição; a tela continua enquanto houver pendentes). Token/segredo só escrita (nunca voltam na API); configurar = owner, sincronizar = editor; configuração e sincronização manual entram no histórico de atividades. Tela: Configurar → Integrações com cartões "Analytics no navegador", "Plataformas" (Shopify/WordPress) e "CRM" (HubSpot/Salesforce, situação da última sincronização e erros do CRM).
- Arquivos principais: packages/shared/src/{entities,config,crm}.ts, packages/snippet/src/integrations.ts, apps/api/src/{crm,publish,cdn,bandit,audit,app}.ts, apps/editor/src/{platforms,api}.ts, apps/editor/src/pages/{Integrations,Activity}.tsx, integrations/wordpress/experimenta/experimenta.php, e2e/tests/integrations.spec.ts
- Como testar manualmente: Configurar → Integrações → ligar Mixpanel/Segment/Amplitude (publica) e abrir o demo com `window.mixpanel = { track: console.log }` definido antes do snippet; Plataformas → copiar o código do Shopify / "Baixar plugin (.zip)"; CRM → HubSpot: token, "Usar sugeridos", ligar, Salvar, "Sincronizar agora". `pnpm --filter @abtest/api exec vitest run src/crm.test.ts src/routes/integrations.test.ts`; `pnpm --filter @abtest/editor exec vitest run src/platforms.test.ts`; `pnpm --filter @abtest/e2e e2e tests/integrations.spec.ts`.
- Observações: snippet 10.231 B gzip (antes 10.233; o despacho genérico ficou menor que o código só de GA4/GTM). Sem migração (entidades `crm` e `crm-state`). **Não validado com contas reais** de HubSpot, Salesforce, Shopify e WordPress: implementado pela documentação das APIs e testado com servidor HTTP falso e stubs. Sem PHP na máquina: o plugin não passou por `php -l`. D-089.

### 2026-10-20 13:42 — Tarefa 19.2 concluída (SDKs server-side em Python, PHP, Go e Java/Kotlin)
- O que foi feito: quatro SDKs com a mesma API e semântica do SDK JS (packages/sdk), sem dependências além da stdlib: baixam `<conta>.sdk.json` da CDN (cache em memória com refresh; no PHP, cache em arquivo compartilhado entre requisições com validade e uso do cache vencido se a CDN cair), decidem flag (ligada + regras + rollout) e campanha server-side (grupo exclusivo → tráfego → pesos) localmente com o mesmo MurmurHash3 x86 32 bits sobre UTF-8, registram a exposição uma vez por usuário e campanha, transformam `track` em conversão nas metas customizadas e mandam tudo em lote para o /collect no mesmo formato (`{events: [...]}`, `url: 'sdk://server'`). As regras imitam as conversões do JS (`String(v)` de número/booleano, `Number(v)` com espaço, vazio, hex/octal/binário, Infinity; `trim` com o conjunto de espaços do JS). Kotlin usa o SDK Java (exemplo no README e na tela). **Vetores de compatibilidade**: `sdks/test-vectors.json` gerado pelo SDK TS (`packages/sdk/src/vectors.test.ts`, `toMatchFileSnapshot`; falha se desatualizado, `pnpm --filter @abtest/sdk vectors` regrava): 23 hashes, 170 ids (vazio, acentos NFC/NFD, emoji com ZWJ, bandeiras, NUL, BOM, U+10FFFF, 1000 caracteres, todos os restos de bytes) × 11 campanhas (pesos 1/2/7, peso zero, tráfego 37,5 / 0,05 / 12,345 / 0, três campanhas num grupo exclusivo, grupo vazio) e × 6 flags (rollout 30 / 12,345 / 0 / 100, desligada, regras com 8 conjuntos de atributos), 85 casos de regra e uma sequência de chamadas com os eventos esperados no /collect. Cada SDK confere tudo decisão por decisão (~6.400 verificações) e testa carga da CDN, falha de rede, fila que volta em falha de envio e timer. Tela: "SDK server-side" em Feature flags e "Como usar no seu backend" na campanha server-side viraram abas por linguagem (Node/TS, Python, PHP, Go, Java, Kotlin) com a conta de verdade, botão copiar e a linha de instalação; a escolha da aba fica no navegador. Workflow `.github/workflows/sdks.yml` roda o Vitest dos vetores e os testes das quatro linguagens em push/PR.
- Arquivos principais: sdks/test-vectors.json, packages/sdk/src/vectors.test.ts, packages/sdk/turbo.json, sdks/python/src/experimenta/__init__.py, sdks/php/src/{Bucketing,Rules,Client}.php, sdks/go/{experimenta,rules}.go, sdks/java/src/main/java/com/experimenta/sdk/{Bucketing,Rules,Client,Json,Decision}.java, testes em sdks/*/tests (Go: experimenta_test.go; Java: src/test/.../VectorsTest.java), sdks/*/README.md, .github/workflows/sdks.yml, apps/editor/src/components/SdkSnippets.tsx, apps/editor/src/pages/{Flags,ServerExperiment}.tsx, e2e/tests/{flags,campaign-types}.spec.ts
- Como testar manualmente: Feature flags → cartão "SDK server-side" → trocar as abas; uma campanha server-side → "Como usar no seu backend". `cd sdks/python && python -m unittest discover -s tests -v`; `cd sdks/php && php tests/vectors_test.php`; `cd sdks/go && go test -race ./...`; `cd sdks/java && mvn -B -DskipTests package && java -cp target/classes:target/test-classes com.experimenta.sdk.VectorsTest`; `pnpm --filter @abtest/sdk exec vitest run src/vectors.test.ts`; `pnpm --filter @abtest/e2e e2e tests/flags.spec.ts tests/campaign-types.spec.ts`.
- Observações: só Python roda na máquina; PHP, Go e Java passaram aqui uma vez com toolchains portáteis num diretório temporário (fora do repositório) e daqui em diante rodam no CI (ver "Bloqueios"). Também passou o `php -l` do plugin do WordPress da 19.1. Snippet inalterado. D-090.

### 2026-10-20 13:58 — Tarefa 19.3 concluída (SDK React Native e base para iOS/Android)
- O que foi feito: pacote `@abtest/react-native` sobre o núcleo de decisão do SDK TS (`flagEnabled`/`flagVariables` extraídos de packages/sdk; campanhas pelo `assign` do snippet, com atribuição persistida como no site). Cliente com id do visitante, atribuições, perfil, fila e config em cache num storage plugável (interface do AsyncStorage, peer opcional; fallback em memória); fila offline em lotes de 50 a cada 10 s e ao ir para o background (AppState), rede fora/5xx/429 seguram, outro 4xx descarta, teto de 1000; sessão nova após 30 min em background; refresh da config a cada 5 min e ao voltar. `ExperimentaProvider` + `useFlag`, `useVariation`/`useExperiment`, `useTrack`, `useScreen`, `useExperimenta`. `screen(nome)` = `pageview` com `url: app://<appId>/<Tela>` (funis por URL, jornadas, páginas e perfis sem mudar o schema; a API passou a normalizar `app://` em `normalizePage`). `identify` liga ao CDP e os atributos valem nas regras; `platform`, `osVersion`, `deviceType`, `appVersion` entram nas regras e no perfil. Vetores de compatibilidade conferidos também pelo cliente do app (job "Vetores" do CI de SDKs). Android: SDK Java ganhou `Client.urlConnectionTransport` (HttpURLConnection) e cai para ele sem `java.net.http`; caminho padrão sem `java.time`. iOS: sem Swift; protocolo completo (sdk.json, hash, flag, campanha, /collect, telas) e guia de Android (threads, lifecycle, R8) em docs/SDK-MOBILE.md. Editor: aba "React Native" nas abas de SDK (Feature flags → "SDKs: servidor e app"; campanha server-side → "Como usar no backend ou no app") com Provider, React Navigation e hooks.
- Arquivos principais: packages/react-native/{package.json,build.mjs,vitest.config.ts,test/react-native-stub.ts}, packages/react-native/src/{client,react,index}.ts(x) e testes (client, react, index, vectors), packages/sdk/src/index.ts, apps/api/src/repo.ts, sdks/java/src/main/java/com/experimenta/sdk/Client.java, sdks/java/src/test/.../VectorsTest.java, sdks/java/README.md, docs/SDK-MOBILE.md, .github/workflows/sdks.yml, package.json (pnpm.overrides), apps/editor/src/components/SdkSnippets.tsx, apps/editor/src/pages/{Flags,ServerExperiment}.tsx, e2e/tests/{flags,campaign-types}.spec.ts
- Como testar manualmente: Feature flags → cartão "SDKs: servidor e app" → aba React Native; campanha server-side → "Como usar no backend ou no app" → React Native. `pnpm --filter @abtest/react-native test`; `pnpm --filter @abtest/react-native build` (dist/index.js ~15 KB); `cd sdks/java && mvn -B -DskipTests package && java -cp target/classes:target/test-classes com.experimenta.sdk.VectorsTest`; `pnpm --filter @abtest/e2e e2e tests/flags.spec.ts tests/campaign-types.spec.ts`.
- Observações: react-native e AsyncStorage são só peers; `pnpm.overrides` na raiz impede o pnpm de instalar o react-native no monorepo (D-091). Java compilado e testado com o JDK 11 portátil (6.462 verificações, 0 falhas). Snippet inalterado. D-091.

### 2026-10-20 15:26 — Tarefa 19.4 concluída (fila de reenvio de webhooks e exportação agendada)
- O que foi feito: **Webhooks** — entrega continua imediata; só a falha vai para a tabela nova `webhook_deliveries` (Postgres e D1): sem resposta/timeout de 10 s/5xx/408/429 entram na fila com recuo exponencial e jitter (6 tentativas em ~26 h: 1 min, 6 min, 36 min, 3,6 h, 21,6 h), outro 4xx fica como falha na hora. Mesmo `X-Abt-Delivery`, corpo e `X-Abt-Signature` em todas as tentativas, `X-Abt-Attempt` conta. Drenagem pelo job de hora em hora e pelo tráfego da conta (cada despacho drena até 10 vencidas em `waitUntil`, no máximo 1×/min), com UPDATE condicional para duas drenagens não entregarem a mesma; teto de 1000 pendentes por webhook; encerradas somem em 7 dias. Tela: ícone "Entregas" em cada webhook (situação, tentativa n de 6, próxima, erro) e "Reenviar" (auditado). **Exportação agendada** — cartão "Exportação de dados" em Configurar → Integrações: eventos brutos (incrementais por cursor (ts, id), até 15 min atrás, sem QA, mapa de calor opcional) e/ou relatórios dos testes em execução, diária ou semanal (hora UTC), para CSV (baixado no editor, gerado de novo no download: zero escrita na KV), S3 e compatíveis (R2/GCS/MinIO, SigV4 próprio com Web Crypto) ou BigQuery (`insertAll` com `insertId`, token por JWT RS256 da conta de serviço). Em passos com vez no estado (job: até 5 por conta/hora; "Exportar agora": um por requisição, a tela repete); erro no destino tenta de novo em 1 h do mesmo ponto. Credenciais só escrita; configurar = owner, exportar = editor; configuração e "Exportar agora" no histórico de atividades.
- Arquivos principais: apps/api/src/{webhooks,exports,sigv4,google,schema,repo,repo-d1,audit,bandit,app}.ts, apps/api/src/routes/integrations.ts, apps/api/drizzle/0012_secret_amphibian.sql, apps/api/migrations-d1/0012_webhook_deliveries.sql, packages/shared/src/exports.ts, apps/editor/src/{api.ts,components/DataExport.tsx,pages/Integrations.tsx,pages/Activity.tsx}, testes apps/api/src/{webhooks,exports,sigv4}.test.ts e routes/integrations.test.ts, e2e/tests/integrations.spec.ts
- Como testar manualmente: Integrações → Webhooks → adicionar `http://127.0.0.1:9/x` com "Publicação", publicar, abrir "Entregas" (Na fila, tentativa 1 de 6) e "Reenviar". Exportação de dados → ligar, CSV, Salvar, "Exportar agora" e baixar o arquivo. `pnpm --filter @abtest/api exec vitest run src/webhooks.test.ts src/exports.test.ts src/sigv4.test.ts src/routes/integrations.test.ts`; `pnpm --filter @abtest/e2e e2e tests/integrations.spec.ts`.
- Observações: **não validado com contas reais** de AWS/R2/GCS/BigQuery (servidores HTTP falsos; SigV4 conferido com os vetores oficiais da AWS). Migração nova 0012 pendente de deploy. Snippet inalterado. D-092.

### Resumo da Fase 19 (ecossistema e mobile)
- Entregue: integrações prontas (Segment, Mixpanel, Amplitude, Shopify, WordPress, HubSpot, Salesforce; 19.1), SDKs server-side em Python, PHP, Go e Java/Kotlin com vetores de compatibilidade (19.2), SDK React Native e base para Android/iOS (19.3), fila de reenvio dos webhooks e exportação agendada para CSV, S3 e BigQuery (19.4).
- Produção: só a 19.1 foi publicada; 19.2–19.4 aguardam deploy (a 19.4 traz a migração D1 0012).
- Pendências da fase: nada validado com contas/aparelhos reais (CRMs, Shopify, WordPress, SDKs nativos, S3/BigQuery); SDKs não publicados em registries; sem Swift para iOS; reenvio de webhook depende de tráfego para ser de minutos.

- Deploy da fase 19 (2026-10-20 16:22): 19.1–19.4 em produção, migração D1 0012 (webhook_deliveries) aplicada. Primeira tentativa foi interrompida por queda de energia depois de API + migração; o backup do D1 dessa rodada não chegou a ser gravado (migração só cria tabela). Deploy refeito por completo.

### 2026-10-20 17:23 — Dados de demonstração das fases 16–19, domínio próprio e bateria de testes
- O que foi feito: `pnpm seed:data` agora preenche as fases 16–19 (ver D-093) e rodou em produção (1.500 visitantes, 13,5 mil eventos). App mudou para https://experimenta.gabrielbraga.app (API `experimenta-api`, demo `experimenta-demo`); URLs do demo migradas no D1. Painel geral mais leve (estourava a CPU do Worker com 6 testes no ar). Smoke de produção atualizado (botão de configurações mudou) e novo `e2e/prod/tour.spec.ts`: todas as telas e relatórios com owner, editor e viewer, sem erro de JS, 5xx ou aviso de erro.
- Testes: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm e2e` (120 passaram), SDK Python (9), produção: smoke + tour (4 passaram).
- Pendência: painel de 30/90 dias ainda pode dar "Limite da versão de testes" no plano grátis (Workers Paid resolve).

### 2026-10-20 17:47 — Demo só com a loja + site SaaS; migração dos dados simulados; menção nos comentários
- O que foi feito: site simples fora do build de produção (raiz → `/loja/`); loja ganhou checkout e obrigado próprios; novo site SaaS em `/saas/`; script de migração dos dados simulados do site simples para a loja (gerado e testado numa cópia local do D1, **ainda não aplicado em produção**); seed gera na loja; lista de @menção abre para cima. docs/PENDENCIAS.md lista o que espera o Workers Paid e a IA paga. D-094.
- Arquivos principais: apps/demo/{vite.config.ts,public/_redirects,loja/*,saas/*}, scripts/{migrar-demo-loja,seed-data}.ts, apps/editor/src/pages/Comments.tsx, docs/PENDENCIAS.md
- Como testar manualmente: `pnpm --filter @abtest/demo dev` e abrir /loja/ (adicionar ao carrinho → Finalizar compra → Pagar) e /saas/; num relatório, comentar com @ no fim da página.
- Testes: `pnpm lint`, `pnpm test`, E2E comments/loja/recos passaram.

### 2026-10-20 18:03 — Workspaces como no VWO, migração aplicada e deploy
- Seletor de workspace no topo da sidebar (D-095); workspace "Fluxo (SaaS)" do demo com snippet próprio; migração dos dados simulados aplicada no D1 e na config da CDN; tabelas com rolagem horizontal no celular.
- Testes: `pnpm lint`, `pnpm test`, `pnpm typecheck`, `pnpm e2e` (120 passaram).

- Deploy completo (2026-10-20 21:25): migrações D1 em dia, API, editor e demo publicados. Workspace `fluxo` completado à mão no D1 (3 membros copiados da demo + projeto), porque a cota acabou no meio do seed e o seed não repete com a conta já existente.

### 2026-10-23 04:01 — Fase 20 concluída (QA externo e conformidade)
- O que foi feito: os 23 itens do relatório "QA do Experimenta" (4 altos, 10 médios, 9 baixos) e a preparação para os selos da VWO. 20.1 painel com agregados diários (`daily_stats`), blocos independentes, 7 dias por padrão, um aviso só e duração com teto (D-096). 20.2 vencedor só com amostra planejada + 7 dias (ou sequencial), melhoria observada, teste no ar abre o relatório, tráfego efetivo, aba Ativos, nomes (D-097). 20.3 mapa de calor que redesenha com o DOM (causa do mapa vazio no celular), período no detalhe, página normalizada única, filtros de domínio e variação, gravações com domínio e mínimo de 10 s (D-098). 20.4 consentimento por padrão + banner no demo, URL alvo restrita e sem PII, sessão em cookie httpOnly com CSRF, CDN com stale-if-error e instalação assíncrona, cadastro e recuperação de senha (D-099). 20.5 acessibilidade e contraste. 20.6 cabeçalhos de segurança/CSP, bloqueio de força bruta, auditoria de login e downloads, exportar/apagar dados de titular, CI de segurança (CodeQL, gitleaks, pnpm audit, Dependabot), SECURITY.md, security.txt e página pública /seguranca (D-100). 20.7 diagnóstico e plano em docs/CONFORMIDADE.md e SGSI documental em docs/seguranca (política, acesso, desenvolvimento, incidentes, continuidade, fornecedores, ROPA, riscos, pessoas, DPA modelo, Declaração de Aplicabilidade × SOC 2).
- Arquivos principais: ver os commits `fase 20: 20.x` e D-096 a D-100; docs/CONFORMIDADE.md, docs/seguranca/*, SECURITY.md, .github/workflows/security.yml, .github/dependabot.yml.
- Como testar manualmente: Painel em 7/30/90 dias; relatório de teste com pouca amostra ("ainda coletando"); Mapas de calor > /loja > Celular; Configurar > Instalação (consentimento e modo assíncrono); login com "Esqueci minha senha"/"Criar conta"; /seguranca sem login; Configurar > Privacidade > dados de um visitante.
- Testes: `pnpm typecheck`, `pnpm lint`, `pnpm test` (API 87+ arquivos nos dois bancos) e `pnpm e2e` (120 passaram). E2E ajustados: rótulo exato da senha (o botão "Mostrar senha" também casava), teste de agenda criado como rascunho (teste pausado agora abre o relatório) e assistente com dados maduros (D-097).
- Observações: drizzle-orm subiu para 0.45 (alerta alto do pnpm audit). Snippet inalterado (10.231 B gzip). Nada publicado: deploy precisa das migrações D1 0013 (regrava `page` dos eventos antigos, consome cota) e 0014, republicar `demo` e `fluxo`, e avisar que contas sem escolha passam a esperar consentimento; usuários logados entram de novo uma vez. Documento do QA com status por item entregue fora do repositório ("QA do Experimenta - status.docx"). Certificados dependem de auditoria externa (Bloqueios).

### 2026-10-27 17:39 â€” Tarefa 21.1 concluÃ­da (mover/redimensionar no editor)
- O que foi feito: item "Mover / redimensionar" no menu de contexto do agent abre janela no estilo da VWO (X, Y, largura, altura, trazer para frente, manter proporÃ§Ã£o, aviso de responsividade, Descartar/Concluir) e um quadro com 8 alÃ§as sobre o elemento; arrastar o quadro move, alÃ§as redimensionam (proporÃ§Ã£o opcional), Escape descarta. Concluir emite um Ãºnico `setStyle` com o que mudou.
- Arquivos principais: packages/agent/src/{resize,editing}.ts, packages/agent/src/agent.test.ts
- Como testar manualmente: editor â†’ clique direito num elemento â†’ Mover / redimensionar; arrastar, puxar alÃ§as, digitar valores, Concluir e conferir a alteraÃ§Ã£o na lista.
- ObservaÃ§Ãµes: D-101. Snippet inalterado.

### 2026-10-27 17:46 â€” Tarefa 21.2 concluÃ­da (filtros das gravaÃ§Ãµes)
- O que foi feito: `/collect` carimba paÃ­s e estado do IP nos pageviews (Cloudflare `request.cf`, ou cabeÃ§alho `cf-ipcountry`; valor vindo do navegador Ã© descartado). `GET /recordings` devolve por sessÃ£o as UTMs da pÃ¡gina de entrada, paÃ­s/estado e os nomes dos eventos, e aceita `segment=<id>` (segmento do CDP). Tela de gravaÃ§Ãµes ganhou filtros de comportamento (frustraÃ§Ã£o, rage, dead, converteu, 5+ cliques, sem cliques; substitui "SÃ³ com frustraÃ§Ã£o"), UTM, paÃ­s, estado, evento e segmento; paÃ­s/estado e UTM aparecem na linha.
- Arquivos principais: packages/shared/src/events.ts, apps/api/src/{app.ts,routes/recordings.ts,routes/cdp.ts,analytics/profiles.ts}, apps/api/src/routes/recordings.test.ts, apps/editor/src/{api.ts,pages/Recordings.tsx}
- Como testar manualmente: Insights â†’ GravaÃ§Ãµes; escolher UTM/evento/segmento. PaÃ­s/estado sÃ³ aparecem em produÃ§Ã£o (Worker) ou atrÃ¡s do Cloudflare.
- ObservaÃ§Ãµes: UTM, geo, evento e comportamento filtram no navegador (opÃ§Ãµes vÃªm das sessÃµes do perÃ­odo); segmento filtra na API. Dados simulados (seed) nÃ£o tÃªm paÃ­s, porque vÃ£o pelo /collect sem cabeÃ§alho da borda.

### 2026-10-27 18:33 â€” Tarefa 21.3 concluÃ­da (eventos do GTM)
- O que foi feito: snippet lÃª o dataLayer (itens jÃ¡ enfileirados e novos `push`) e transforma `dataLayer.push({ event })` em evento do Experimenta (metas, funis, segmentos, filtros), ignorando `gtm.*` e o que a prÃ³pria integraÃ§Ã£o GTM empurra. Liga em Configurar â†’ IntegraÃ§Ãµes â†’ "Eventos do GTM (dataLayer)". Funil: passo "Evento (custom ou GTM)" com sugestÃµes dos eventos vistos e filtro "Fez o evento" no relatÃ³rio (`event` em `/analytics/funnel/:id`, que tambÃ©m devolve `eventNames`). Snippet compilado em es2020 (D-102): 10.071 B gzip com a novidade.
- Arquivos principais: packages/snippet/src/{gtm,main}.ts, packages/snippet/src/gtm.test.ts, packages/snippet/build.mjs, packages/shared/src/{entities,config}.ts, apps/api/src/{publish.ts,routes/data.ts}, apps/api/src/routes/{funnel,integrations}.test.ts, apps/editor/src/pages/{Funnels,Integrations}.tsx, docs/EVENTOS.md
- Como testar manualmente: ligar "Eventos do GTM", abrir a loja e rodar `dataLayer.push({event:'lead'})` no console; o evento aparece em Dados â†’ Eventos e no filtro do funil.
- ObservaÃ§Ãµes: D-102.

### 2026-10-27 18:33 â€” Tarefa 21.4 concluÃ­da (identify com o user_id do site)
- O que foi feito: opÃ§Ã£o "user_id do site como identificaÃ§Ã£o" em IntegraÃ§Ãµes: o `user_id`/`userId` que o site jÃ¡ pÃµe no dataLayer ou no `gtag('config'|'set', â€¦, { user_id })` vira identify automÃ¡tico (sÃ³ quando muda), juntando dispositivos no mesmo perfil do CDP sem `abq.push(['identify'])`.
- Arquivos principais: os mesmos da 21.3 (packages/snippet/src/gtm.ts, entidade `integrations.gtmUserId`, config `dataLayer.userId`).
- Como testar manualmente: ligar a opÃ§Ã£o, rodar `dataLayer.push({user_id:'cliente-1'})` na loja e ver o perfil identificado em Dados â†’ Perfis.

### 2026-10-27 18:37 â€” Tarefa 21.5 concluÃ­da (configuraÃ§Ã£o em passos)
- O que foi feito: janela de configuraÃ§Ãµes do experimento virou assistente com 4 passos: HipÃ³tese (URL) â†’ VariaÃ§Ã£o â†’ Objetivos â†’ Preview e QA. Chips mostram âœ“ quando o passo estÃ¡ completo; "PrÃ³ximo" sÃ³ avanÃ§a com o passo completo e o rodapÃ© diz o que falta; Voltar/Concluir; status no rodapÃ©. Passo VariaÃ§Ã£o mostra as alteraÃ§Ãµes por variaÃ§Ã£o; passo Preview e QA abre o link de prÃ©-visualizaÃ§Ã£o (log de QA vem na 21.7).
- Arquivos principais: apps/editor/src/components/SettingsPanel.tsx (+ SettingsPanel.test.ts), apps/editor/src/EditorView.tsx, E2E ajustados (publish-flow, audiences, loja, mvt, idea-to-test, prod/smoke) para clicar no passo antes dos campos.
- Como testar manualmente: abrir um teste no editor â†’ ConfiguraÃ§Ãµes; tentar "PrÃ³ximo" sem hipÃ³tese; preencher e seguir atÃ© Preview e QA.
- ObservaÃ§Ãµes: D-103.

### 2026-10-27 18:48 â€” Tarefa 21.6 concluÃ­da (segmentos de audiÃªncia)
- O que foi feito: regras novas de audiÃªncia â€” sistema operacional, origem do trÃ¡fego (direto, referral, social, busca, mÃ­dia paga, CRM/e-mail), pÃ¡gina de entrada, parÃ¢metro de URL, localizaÃ§Ã£o (paÃ­s/estado via `GET /geo`, 1Ã—/sessÃ£o) e "clicou em elemento". Dispositivo, novo/retorno, pÃ¡ginas vistas, UTM e eventos (inclusive GTM) jÃ¡ existiam. Tela de AudiÃªncias com campos e resumo de cada uma.
- Arquivos principais: packages/shared/src/entities.ts, packages/snippet/src/{audience,data,runtime}.ts, apps/api/src/app.ts (`/geo`), apps/editor/src/pages/Audiences.tsx, packages/snippet/src/audience.test.ts
- Como testar manualmente: Dados â†’ AudiÃªncias â†’ nova regra "Origem do trÃ¡fego: CRM / e-mail"; abrir a loja com `?utm_medium=email` numa aba anÃ´nima.
- ObservaÃ§Ãµes: D-104. Geo sÃ³ funciona atrÃ¡s do Cloudflare (produÃ§Ã£o).

### 2026-10-27 18:48 â€” Tarefa 21.7 concluÃ­da (Preview e QA)
- O que foi feito: painel de QA no site (Shadow DOM) com log por pÃ¡gina da sessÃ£o: variaÃ§Ã£o aplicada, regra de URL que nÃ£o bateu, fora da audiÃªncia/trÃ¡fego, alteraÃ§Ã£o que nÃ£o achou o elemento e metas que dispararam. Aparece no modo QA (`?ab_force`) e no link de prÃ©-visualizaÃ§Ã£o (que agora registra as metas sÃ³ localmente). Passo "Preview e QA" da configuraÃ§Ã£o leva ao link de prÃ©-visualizaÃ§Ã£o e aos links de modo QA por variaÃ§Ã£o. Para caber no limite, o handshake do modo ediÃ§Ã£o e o painel saÃ­ram do runtime para `edit.js` e `qa.js` (sob demanda): runtime 9.914 B gzip.
- Arquivos principais: packages/snippet/src/{qapanel,qa-entry,edit-entry,main,preview,qa,engage}.ts, packages/snippet/build.mjs, apps/api/src/cdn-fs.ts, scripts/deploy-cloudflare.ts, apps/editor/src/EditorView.tsx, packages/snippet/src/{qapanel,tracking}.test.ts, docs/EVENTOS.md
- Como testar manualmente: ConfiguraÃ§Ãµes â†’ Preview e QA â†’ link de uma variaÃ§Ã£o (teste publicado e em execuÃ§Ã£o) ou "Criar link de prÃ©-visualizaÃ§Ã£o"; navegar e clicar na meta para ver o log.
- Testes: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm e2e` (120 passaram).
- ObservaÃ§Ãµes: D-104. Deploy precisa subir `qa.js` e `edit.js` na KV (jÃ¡ no script); sem eles o modo ediÃ§Ã£o nÃ£o abre.

### Resumo da Fase 21 (feedback "Conversion Rate Optimization (1).pdf")
- Entregue: mover/redimensionar livre (21.1), filtros das gravaÃ§Ãµes por UTM, paÃ­s/estado, comportamento, evento e segmento (21.2), eventos do GTM (21.3), user_id do site como identify (21.4), configuraÃ§Ã£o em passos (21.5), novas regras de audiÃªncia (21.6), painel de Preview e QA (21.7). DecisÃµes D-101 a D-104.
- Sem migraÃ§Ã£o de banco nesta fase. Deploy: `pnpm deploy:cf` (sobe abt.js, qa.js, edit.js, agent.js e recompila as configs). A Fase 20 ainda nÃ£o tinha sido publicada: este deploy leva junto as migraÃ§Ãµes D1 0013 e 0014 dela.

- Deploy das Fases 20 e 21 (2026-10-27): `pnpm deploy:cf` manual concluído (bundles com qa.js/edit.js na KV, configs demo/fluxo recompiladas, migrações D1, API, editor e demo).

### 2026-10-27 — Deploy automático pós-push
- O que foi feito: `.github/workflows/deploy.yml` — push na main roda lint, typecheck, testes e E2E e, passando, `pnpm deploy:cf`. E2E com 1 nova tentativa no CI. CLAUDE.md: ciclo da tarefa termina em `git push`. D-105, docs/DEPLOY.md.
- Pendência humana: criar o token da Cloudflare e gravar o segredo `CLOUDFLARE_API_TOKEN` no GitHub (instruções em docs/DEPLOY.md). Até lá o job de deploy falha (os testes rodam).

### 2026-10-27 — Segurança: zod 4
- `pnpm audit` acusava alta no zod 3 (GHSA-mrhx-c7xc-m3w5) e deixava o workflow "Segurança" vermelho. Exceção temporária (D-106) e, em seguida, migração para zod 4.6.7 + @hono/zod-openapi 1.6 (D-107); exceção removida.
- Testes: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm e2e` (120 passaram; idea-to-test falhou uma vez sob carga e passou isolado e na rodada seguinte).

### 2026-11-06 — Correções: menu da lista de experimentos e player de gravações (D-108)
- Lista de experimentos: menu "…" em `position: fixed` (antes cortado pelo `overflow-x-auto` da tabela e gerando rolagem), abre para cima perto do fim da tela, acompanha a rolagem, fecha com clique fora e Esc; itens empilhados.
- Player de gravações: "Pular inatividade" próprio (`apps/editor/src/inactivity.ts`, teste em `inactivity.test.ts`), trechos > 3 s sem interação pulados e hachurados na linha do tempo; `skipInactive` do rrweb desligado.
- Nota: a lista "Linha do tempo" da gravação mostra só eventos rastreados (páginas, cliques, conversões); movimento e rolagem ficam só na gravação. Sessão longa com poucos eventos = visitante parado.
- Testes: `pnpm lint`, `pnpm test`, `pnpm e2e` (120 passaram; E2E do agendamento cobre o clique fora). CI e deploy automático concluídos (commits 25e4035 a a358598).

### 2026-11-11 17:05 — Tarefas 22.1 a 22.3 concluídas (feedback CRO 3 e Rodada 2)
- 22.1 Configuração: Concluir confere os 4 passos (abre o primeiro incompleto e lista o que falta; só avisos pedem 2º clique "Concluir mesmo assim"). Pesos viram % que somam 100: mudar uma variação ajusta as outras (`rebalance` em `store.ts`; 50→30 dava 63%/38%). Tráfego fora de 0–100 mostra erro no campo e segura Próximo/Concluir. Avisos (peso 0, variação sem alteração, tráfego 0) no Preview e QA. Status escolhido aparece como "vale ao publicar" e selo/aviso de teste no ar seguem o status publicado. Aviso de pausa em português, "publicação N" em vez de "versão N", tempo real de propagação (~6 min pelo cache do script).
- 22.2 Erro da criação de experimento aparece embaixo da URL, dentro do modal; avisos (toasts) vão para a camada do topo (popover) e ficam acima de qualquer `<dialog>`; `Modal` com `aria-labelledby`.
- 22.3 Snippet: regra "é" compara domínio e caminho (parâmetros só contam se a regra tiver `?`); `?abt_preview`/`?ab_force` valem como consentimento do testador; painel de QA avisa quando o experimento forçado não está na configuração carregada (com número e hora da publicação).
- Arquivos: apps/editor/src/{store.ts,EditorView.tsx,ui.tsx,components/SettingsPanel.tsx,pages/Experiments.tsx}, packages/snippet/src/{segment,main,qapanel,qa-entry}.ts, E2E (fechar configurações pelo X; textos de publicação).
- Testes: `pnpm test`, `pnpm lint`, E2E publish-flow/loja/extension. Runtime 9.944 B gzip.
- Observações: D-109.

### 2026-11-11 17:50 — Tarefas 22.4 e 22.5 concluídas (Fase 22 fechada)
- 22.4 Editor visual: modo Editar e mapa de calor congelam o site — animações CSS no estado final e intervalos do site suspensos (`freezeTimers` no snippet, instalado antes dos scripts do site, ativo com `html[data-abt-freeze]` posto pelo agent). Banners de consentimento (OneTrust, Cookiebot, Usercentrics, Didomi, o do demo…) escondidos no editor e no mapa. Campo Texto aplica enquanto digita (uma entrada no histórico). Contador da variação soma CSS e JS. Pré-visualizar não encolhe. Salvar manda `baseUpdatedAt`: se outra sessão salvou antes, a API responde 409 e o editor oferece "Recarregar" em vez de sobrescrever (nome, alterações).
- 22.5 Telas: filtro de experimento do mapa só com os testes da página (com status e chave); chave editável enquanto rascunho; menu "Rollout" e aba "Pop-ups e barras"; relatório com "Coletando" na tabela e ícone de ampulheta antes da amostra; título dos insights explica os 7 dias fixos; domínios ocultos na URL (`?ocultos=`); gravações mostram a % amostrada (padrão do servidor vem em `GET /account/settings`); OneTrust/Cookiebot/GCM já preenchem a categoria padrão.
- Não feito: /loja em duas linhas (o agrupamento por `normalizePage` já junta título e caminho; não reproduzi sem os dados de produção); snippet em CDN separada (infra, D-109); itens "não verificados" da rodada 1 seguem pendentes de teste no celular.
- Testes: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm e2e` (120 passaram). Runtime 10.008 B gzip.

### 2026-11-11 18:40 — Tarefa 22.6 concluída (pendências + Sites com localização)
- Pedido do Rafa (WhatsApp, sem mais contexto): "Nome, domínio e site / Site tem que ter location / pt-br, en, es". Lido como cadastro de sites com localização. Não havia tela para cadastrar site (por isso o "assineumcarro.com.br não é um site deste workspace" do PDF). Nova tela Configurar → Sites: nome, domínio (sai da URL), site e localização pt-BR/en/es; `PUT /projects/{id}`, `locale` em `GET/POST /projects`. O erro da criação de experimento tem o botão "Cadastrar site".
- /loja em duas linhas: a lista de páginas agrupa http e https (a tela mostra sem protocolo, por isso pareciam iguais); não deu para conferir nos dados de produção.
- Snippet no domínio próprio `experimenta-cdn.gabrielbraga.app` (mesmo Worker; nesse host só `GET /cdn/*` responde). A tela Instalação passa a mostrar esse endereço; o antigo (`experimenta-api…/cdn/`) continua funcionando.
- Verificados: tabelas no celular (E2E em 390 px sem rolagem lateral) e "(saiu do site)" nos insights vira "A maioria sai do site." (teste já existente).
- Migrações: Postgres `drizzle/0014_low_komodo.sql`, D1 `migrations-d1/0015_project_locale.sql` (o deploy aplica).
- Testes: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm e2e` (123 passaram). D-110.

### 2026-11-11 19:27 — CI: teste instável de `ai.test.ts` bloqueava o deploy
- Os dois últimos "Testes e deploy" (e6087a1, 8b63f91) falharam em `pnpm test`: "dois passos ao mesmo tempo…" estourava 30 s. O teste supunha que o primeiro pedido sempre ganha a vez do modelo; sob carga no CI o segundo ganhava e o `await` esperava um modelo que só respondia depois. Agora aceita qualquer ordem (`Promise.race`). Deploy da Fase 22 ainda não tinha saído.

### 2026-11-24 13:37 — Fase 23 concluída (QA "Rodada 4 · 23/11")
- Arquivar/Iniciar/Pausar da lista: o CORS privado não liberava PATCH (o preflight barrava em ~30 ms e o app dizia "limite da versão de testes"). Liberado; escrita sem resposta agora diz que a API não respondeu à ação, o aviso de limite fica só para consultas.
- Validações: regex e regra vazia, URL dividida igual ao controle (criação, passo Variação e API ao ir ao ar), seletor CSS da meta, meta duplicada, nome até 200 (campo e mensagem em português), chave da flag; flag em rascunho (fora do sdk.json); categoria do consentimento obrigatória e já preenchida.
- Gravações: `pauseAnimation: false` no rrweb (pausado, o fade do slide congelava em opacidade 0); sessões com `ab_force`/`abt_preview` marcadas QA e fora da lista por padrão; a página de `?ab_force=off` não é mais gravada.
- Mapa de movimento: o desenho cobre a largura toda (E2E em escala 1, 1,25 e 1,5). As posições são fração da largura gravada; em tela mais larga que o visualizador o site abria mais estreito e as manchas caíam fora do lugar. O visualizador (desktop) abre o site na largura mediana gravada, reduzido. Causa inferida: não houve acesso aos dados de produção.
- Editor: texto de volta ao original tira a alteração (painel e direto no site); Configurações em `<dialog>` (Esc, foco preso e devolvido); barra sem pulo e sem estouro de 1024 a 1920 px; tempo da IA.
- Acessibilidade/visual: E2E percorre todas as telas do menu conferindo nome dos controles, cabeçalhos, fonte >= 11 px e título igual ao menu; link "Pular para o conteúdo"; contraste, botões 28/32 px, código com quebra de linha, coluna de ações fixa, aviso único no Painel, rótulos de seção iguais.
- Desempenho: telas sob demanda (JS inicial 752 → 370 KB); demo, Shopify, WordPress e SDKs com o script no domínio da CDN. "35 variações da fonte Inter" não existe no CSS publicado (só Inter Tight, Fraunces e JetBrains Mono): provável extensão do navegador de quem testou.
- Não mexido: cache de 5 min do script (D-109). Pendente de teste manual: publicar/Iniciar em produção, celular físico.
- Testes: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm e2e` (133, com 1 nova tentativa como no CI). D-111.
