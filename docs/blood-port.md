# Port para Blood e blood-web

Checklist para portar o NMS Archive aos poucos. A `blood` é a branch principal do port até ele ficar pronto. O app Next.js continua sendo o oficial até a troca da Fase 5.

**Estado:** Fase 5 em andamento na `blood`. Docker, cópias e o save regravado estão prontos. **Próximo passo:** você carrega `blood/data/saves/save2-blood.hg` no jogo e usa o port no dia a dia, com o app Next ainda disponível.

## Como usar

- Siga as fases em ordem. Dentro de uma fase, a ordem da lista já respeita as dependências.
- Marque um item só quando ele compilar e os testes dele passarem.
- Ao parar, atualize **Estado** e **Próximo passo** acima e anote o que descobriu no [diário](#diário).
- O código novo fica em `blood/`. Não altere `src/` durante o port.

### Branches

Durante o port, a `blood` faz o papel da `main`.

1. Cada fase começa numa branch nova, criada a partir da `blood` atualizada.
2. Quando o **Pronto quando** da fase for atendido, a branch é mergeada na `blood`. Pull request de fase aponta para `blood`, não para `main`.
3. A fase seguinte só começa depois desse merge.
4. A `blood` só vai para a `main` com o port pronto, no fim da Fase 5.

| Fase | Branch |
|---|---|
| 0 a 3 | `feat/blood-fase0`, `feat/blood-fase1`, `feat/blood-fase2`, `feat/blood-fase3` |
| 4 | Uma por parte: `feat/blood-fase4a` até `feat/blood-fase4e` |
| 5 | `feat/blood-fase5` |

Não use nomes como `blood/fase0`: o git não aceita uma branch `blood/...` enquanto existir a branch `blood`.

```sh
git switch blood
git switch -c feat/blood-fase0
# ao terminar a fase
git switch blood
git merge --no-ff feat/blood-fase0
```

### Rótulos


| Rótulo | Significado |
|---|---|
| Direto | Há equivalente em Blood ou no blood-web |
| Adaptar | Há equivalente, mas o mecanismo muda |
| Refazer | Não há equivalente pronto |

## Alvo

- [blood-web](https://github.com/anomalyco/blood-web), commit `6c5bf35a295272aa863b7b6f11ff21ebdbd56eaa`, com Blood 0.0.28.
- O blood-web se declara experimental e pode mudar ou sumir. O Blood é pré-alpha, sem compatibilidade entre versões. Só troque de versão entre fases.
- A skill `rust-to-blood` ensina Rust para Blood. Aqui a origem é TypeScript, então ela serve para sintaxe e erros do compilador.
- As APIs citadas foram lidas nos repositórios em 2026-12-31. O `examples/crud` desse commit compilou e abriu no navegador no mesmo dia.

## Regras do port

1. **Uma única ilha SPA.** O save aberto vive em memória e se perderia numa recarga. O servidor devolve o mesmo HTML em toda rota.
2. **O `.hg` é lido no navegador.** O POST leva só o item arquivado. A rota local da pasta do jogo continua como é hoje.
3. **O estado da ilha guarda o save como bytes.** Ele precisa ser `web.Wire`, e não encontrei essa implementação para `std.json.Value`.
4. **Um só JS próprio, `public/page.js`:** aviso ao sair com alteração (`beforeunload`) e conversão de imagem para WebP com perda. O encoder WebP do Blood é só sem perda.
5. **O visual não muda.** Tailwind pelo CLI standalone, com classes literais nos arquivos `.blood`.
6. **`.nmsitem` continua na versão 1** e o schema do SQLite não muda.

### Proteção dos dados

- Use cópias: banco em `blood/data/`, saves de `.others/`. Não abra `data/nmsarchive.db` nem a pasta da Steam durante o port.
- `blood/data/` já é ignorado pelo git, pela regra `data/`. Guarde as cópias só ali.
- `sql.sqlite.Open` muda o banco para WAL. Não abra o mesmo arquivo nos dois apps ao mesmo tempo.

### Estrutura

```
blood/
  workspace.blood      toolchain 0.0.28
  core/                archive.core: funções puras, caps []
  contract/            tipos e Endpoints RPC
  ui/                  componentes, estado, rotas e textos
  wasm/                exporta bw_call
  server/              HTTP, SQLite e pasta do jogo
  public/              app.css, fontes e page.js
  tests/golden/        saídas de referência geradas pelo TypeScript
```

## Fase 0: ferramentas

As ferramentas e o `wasm-ld` estão instalados nesta máquina.

- [x] `wasm-ld` do pacote `lld` (`wasm-ld --version` mostra LLD 23.1.7)
- [x] Blood 0.0.28 como padrão e 0.0.20 para o `blood-mcp`, em `~/.blood`
- [x] [blood-mcp](https://github.com/AndreaGriffiths11/blood-mcp) em `~/.local/bin`, configurado em `~/.cursor/mcp.json`
- [x] [blood-lsp](https://github.com/malaow3/blood-lsp) 0.2.7 em `~/.cargo/bin`, com a extensão `conikeec.blood`
- [x] [Skill rust-to-blood](https://github.com/Shaf2665/blood-port-skill) em `~/.agents/skills` e `~/.claude/skills`; `scripts/verify.sh` passou com 35 testes Blood e 3 Rust
- [x] Compilar `examples/crud` do blood-web e abrir no navegador. No commit fixado: `blood check`, `blood lint`, 396 testes nativos, `crud.wasm` com 0 imports e `bw_call`, `bun js/test.mjs`. No navegador a ilha hidratou, listou 3 tarefas, abriu o detalhe, fez login e criou a tarefa 4
- [x] Criar `blood/workspace.blood` e os pacotes vazios; `blood check`, `blood lint` e `blood test --engine native` passam (5 testes)
- [x] Apontar o `blood-mcp` para `blood/`. `${workspaceFolder}` não foi expandido nesta sessão; a raiz agora é o caminho absoluto de `blood/` em `.cursor/mcp.json` e em `~/.cursor/mcp.json`. Um servidor novo respondeu `blood check: ok` e os 5 testes

**Pronto quando:** o exemplo abre no navegador e o workspace vazio compila.

## Fase 1: provas

Quatro protótipos pequenos para descobrir cedo se o port é viável.

- [x] **Save:** abrir e regravar `save2.hg` em WASM, mantendo o JSON equivalente, o texto dos números e os 940 bytes acima de 0x7F
- [x] **Desempenho:** abrir em até 2 s, editar em até 500 ms, usar até 512 MB no navegador
- [x] **Banco:** ler uma cópia de `nmsarchive.db`, gravar um item e reabrir a cópia no app Next
- [x] **Interface:** diálogo sobre diálogo, ícone SVG criado após o carregamento, arraste entre slots e arquivo solto num input
- [x] Anotar os resultados no diário e decidir se continua

| Falhou | O que fazer |
|---|---|
| Save ou banco | Parar o port |
| Desempenho | Processar num Worker próprio em JS que carrega o mesmo WASM |
| Interface | Refazer só a peça afetada |

O que já foi medido em `save2.hg`: 6,9 MB de JSON em 14 blocos e 323 mil números. O `JSON.parse` atual muda o texto de cerca de 89 mil deles (`1.0` vira `1`). O `std.json.Value` guarda o texto exato.

## Fase 2: núcleo

Destino: `blood/core/`. Porte cada arquivo junto com o teste dele.

### Leitura e gravação

- [x] Script que gera as saídas de referência com o código TypeScript. Saída de save real não entra no git
- [x] `nms/value.ts` (Direto)
- [x] `nms/detect.ts` e `nms/lz4-blocks.ts` (Direto): `pkg/lz4` com `compress_block` e `decompress_block`. Só o header de 16 bytes é escrito à mão. Nunca `compress_frame`
- [x] `nms/json.ts` (Adaptar): Latin-1 para UTF-8, parse, e o inverso na gravação. Acima de U+00FF sai como `\uXXXX`
- [x] `nms/mapping.ts` (Direto): preservar ordem e chaves desconhecidas
- [x] `nms/player.ts` e `nms/galaxies.ts` (Direto)
- [x] `nms/parse.ts` e `nms/write.ts` (Direto)
- [x] `sha256.ts` (Direto): `std.crypto`

### Categorias (`nms/extract/`)

- [x] `types.ts`, `names.ts`, `array.ts`, `inventory-layout.ts`
- [x] `ship-type.ts`, `multitool-type.ts`, `freighter-type.ts`
- [x] `ships.ts`
- [x] `multitools.ts`
- [x] `companions.ts` e `companion-battle.ts`
- [x] `exosuit.ts`
- [x] `freighters.ts`
- [x] `frigates.ts`
- [x] `squadron.ts`
- [x] `bases.ts`
- [x] `wonders.ts`
- [x] `index.ts` e `nms/reorder.ts`
- [x] `apply-depth.ts`: por último e com todos os testes. É a maior concentração de regras

### Regras do arquivo (`src/lib/`)

- [x] `types/nms.ts` e `types/archive.ts`
- [x] `validations.ts` (Adaptar): Zod vira `@derive(std.Json)` com validação explícita
- [x] `nmsitem.ts` e `archive-export.ts`
- [x] `nmsitem-zip.ts` (Direto): `pkg/zip`
- [x] `auto-tags.ts`
- [x] `archive-match.ts`, `archive-filters.ts`, `type-groups.ts`
- [x] `list-columns.ts`, `item-nav.ts`, `apply-preview.ts`
- [x] `archive-url.ts`, `archive-view.ts`, `operation-labels.ts`
- [x] `nms/save-files.ts`

**Pronto quando:** os casos de `tests/nms`, `tests/lib` e `src/types` passam em Blood, ou a exclusão está explicada no diário.

## Fase 3: servidor

Destino: `blood/contract/` e `blood/server/`.

- [x] Contrato (Adaptar): as 21 procedures tRPC viram `web.Endpoint`, com os mesmos nomes. Substitui `trpc/router.ts`, `trpc/trpc.ts`, `routers/` (incluindo `logs.ts`) e `lib/trpc.ts`
- [x] Servidor em `127.0.0.1`, com limite de corpo de 64 MB para o save e 80 MB para restauração. O padrão é 1 MiB
- [x] `paths.ts` (Direto): caminhos de dados e variáveis de ambiente
- [x] `health.ts` e a rota de saúde
- [x] `db.ts` e migrations (Adaptar): banco existente recebe só marca de versão; banco novo roda o mesmo SQL
- [x] `archive-service.ts` e `operations.ts` (Adaptar): conferir antes como o Prisma gravou datas e JSON
- [x] `sqlite-errors.ts`
- [x] `backup.ts` (Adaptar): `Sqlite.export_bytes()`. Restaurar exige fechar o banco, trocar o arquivo e reabrir
- [x] `game-folder.ts` (Adaptar): manter zenity, checagem de host, conflito por data, backup e troca atômica
- [x] `screenshots.ts` (Adaptar): WebP como corpo binário, porque não achei parser multipart no `pkg/http`. Manter magic bytes e nome UUID
- [x] `mapping-node.ts` (Adaptar): download por `http.Client`; se falhar, aceitar `mapping.json` local
- [x] Redirects de `/deepspace` e `/spacestation`, também em `/archive`

**Pronto quando:** os casos de `tests/server` passam em Blood.

## Fase 4: interface

Compare cada tela com a atual antes de seguir para a próxima.

### 4a. Base (`components/ui`)

- [x] CSS: Tailwind standalone, tokens de `globals.css`, fontes Geist locais e `favicon.ico`
- [x] `utils.ts` (Adaptar): só os auxiliares ainda usados
- [x] Gerador de `messages.blood` a partir de `messages/pt-BR/*.json`. Os JSON continuam sendo a fonte
- [x] `i18n/format.tsx` e `game-terms.ts`: formato pt-BR próprio, fuso de São Paulo. `request.ts` e `locales.ts` viram constantes do idioma
- [x] `icons.blood`: só os SVGs do Lucide em uso, com a licença no `NOTICE`
- [x] `button`, `card`, `input`, `textarea`, `label`, `separator`, `table`, `skeleton` (Direto)
- [x] `dialog` (Adaptar): `web.ui.Dialog.draw_slots`, com cabeçalho e rodapé fixos
- [x] `sheet` (Adaptar): `<dialog>` posicionado na lateral
- [x] `dropdown-menu` (Refazer): `web.ui.Popover` com setas, Home, End e `role="menu"`
- [x] `tooltip` (Refazer): CSS em hover e foco, com `aria-describedby`
- [x] `sonner` (Adaptar): `web.ui.ToastQueue`
- [x] `sidebar` (Refazer): só os subcomponentes usados; cookie lido no servidor. `use-mobile.ts` vira media query no CSS
- [x] `public/page.js`

### 4b. Estado e layout

- [x] Rotas e página inicial da ilha: `Subs.route`, `Cmds.navigate`
- [x] `save-session.ts` (Adaptar): sem IndexedDB. Hoje a sessão é apagada em todo início
- [x] `save-location.ts` (Adaptar): só o caminho pela rota local
- [x] `session-activity.ts` (Adaptar)
- [x] `layout.tsx` e `app-shell`
- [x] `app-sidebar`
- [x] `activity-rail`
- [x] `collapsible-card`
- [x] `theme-provider` e `theme-toggle` (Adaptar): `data-theme` no `<html>` e nova variante `dark` no CSS

### 4c. Arquivo (`components/items`)

- [x] `item-tags`, `card-open-target`, `seed-line`, `list-view-toggle`
- [x] `item-grid` e `item-table`
- [x] `tag-input` (Refazer): o `Combobox` escolhe um valor só. Escrever chips, vírgula, ponto e vírgula e Backspace
- [x] `archive-filters`
- [x] `archive-home-page`, `archive-home`, `grouped-archive-home`
- [x] `screenshot-field` e `screenshot-client.ts` (Adaptar): `page.js` converte e a ilha envia
- [x] `companion-rank-field` e `multitool-type-field`
- [x] `confirm-delete-dialog` e `version-mismatch-dialog`
- [x] `item-detail-dialog`
- [x] `export-menu` e `archive-item-actions`

### 4d. Save aberto

- [x] `upload-dropzone` (Adaptar): `<input type="file">` visível na área toda. Ilhas ainda não recebem `drop` ([issue #119](https://github.com/anomalyco/blood-web/issues/119))
- [x] `save-location-panel`
- [x] `save-dashboard` e `save-context-switch`
- [x] `currencies-dialog`
- [x] `category-view`, `save-category-panel` e `save-slot-grid` (Refazer o arraste): o `Sortable` insere e desloca, mas aqui a regra é **trocar dois índices**. Usar os eventos de ponteiro, sem teclado
- [x] `save-item-detail-dialog`: anterior e próximo também nas setas
- [x] `archive-item-dialog`
- [x] `apply-to-save-dialog` e `import-model-dialog`: só depois de `apply-depth` completo
- [x] `save-in-place` e `save-actions-menu`

### 4e. Configurações

- [x] `settings/page.tsx`: backup, restauração, mapping e histórico
- [x] `tags-panel`
- [x] `locale-select`

**Pronto quando:** abrir, arquivar, aplicar, reordenar, gravar e restaurar funcionam, com teclado, nos dois temas e no celular.

## Fase 5: troca

- [x] Docker com o binário e os assets, usuário 1000, `127.0.0.1` e healthcheck
- [x] Guardar uma cópia do banco e dos saves
- [ ] Carregar no jogo um save gravado pelo port
- [ ] Usar o port no dia a dia por um tempo, com o app Next ainda disponível
- [ ] Atualizar `docs/`, `README.md` e `.cursor/rules/`
- [ ] Decidir a remoção do app Next
- [ ] Mergear a `blood` na `main`

## Não portar

| Arquivo | Motivo |
|---|---|
| `ui/tabs`, `ship-panel`, `ship-detail-dialog`, `archive-ship-dialog` | Nenhum uso |
| `providers`, `save-session-hydrator` | `App.on_mount` faz a carga inicial |
| `nms/client.ts`, `worker.ts`, `worker-protocol.ts` | O blood-web não tem Web Worker de navegador. Voltam se a prova de desempenho falhar |
| `nms/fs-access.ts` | A pasta escolhida pelo navegador nunca é ligada. Só `fsErrorMessage` é usada; levar o tratamento de erro para a interface |

Também ficam fora: a lista "Ainda não no código" de [decisions.md](./decisions.md), novos idiomas, mudanças visuais, Fase 6 e Colossal Archive.

## Verificação

Em `blood/`, ao fim de cada item:

```sh
blood check --all-errors
blood lint
blood test --engine native
```

Na raiz, para confirmar que o app atual continua inteiro. Em 2026-12-31 eram 213 testes passando:

```sh
npm test
```

Compare saves com o TypeScript por **equivalência de JSON**, não byte a byte. O TypeScript reescreve números e o compressor LZ4 é outro.

## Diário

Registre data, o que foi feito, o que travou e o que mudou no plano.

- **2026-12-31:** plano criado. Nenhum código portado.
- **2026-12-31:** ferramentas Blood instaladas globalmente. Definido que cada fase sai da `blood` e volta para ela.
- **2026-12-31:** `lld` instalado; `wasm-ld` 23.1.7 disponível.
- **2026-12-31:** Fase 0 fechada. `examples/crud` compilou (211211 bytes) e funcionou em `http://127.0.0.1:4177`. Workspace vazio em `blood/` com `archive.core`, `archive.contract`, `archive.ui`, `archive.wasm` e `archive.server`. O `blood-mcp` desta sessão caiu depois da troca de raiz; recarregar o servidor no Cursor antes da Fase 1. `npm test` continua com 213 testes. A Fase 2 continua bloqueada até as provas da Fase 1.
- **2026-12-31:** Fase 1 fechada. Gate: continuar. Save: `save2.hg` com 14 blocos, 6.860.849 bytes de JSON, 940 bytes acima de 0x7F e `numbers_kept=true`, no nativo (261 ms) e no navegador. Desempenho no navegador: abrir 446,7 ms, editar 153,6 ms, memória WASM 174.129.152 bytes. Banco: cópia em `blood/data/spike.db`, 106 itens lidos, 1 gravado, cópia reaberta no Next em `127.0.0.1:3010` (107 itens; o item aparece na busca). O banco real ficou em `journal_mode=delete` e com o mesmo SHA-256. Interface em `127.0.0.1:4179`: diálogo sobre diálogo, SVG criado depois do clique, troca de slots por ponteiro e arquivo lido pelo input. `web.host.dispatch_bare` não serve para diálogo nem para `Cmds.read_files`; a ilha usa `web.host.dispatch`. `blood check`, `blood lint` e 7 testes Blood passam. `npm test` continua com 213 testes.
- **2026-12-31:** Fase 2 fechada. Núcleo em `blood/core/`. `scripts/blood-golden.ts` grava `blood/tests/golden/synthetic.json` (versionável) e `saves.local.json` (gitignorado). Mapping copiado para `blood/data/mapping.json`. Saves lidos de `.others/`. `NMSITEM_SCHEMA_VERSION` continua 1. `src/` intacto. `blood check --all-errors`, `blood lint` (só advice) e `blood test --engine native`: 61 testes. `npm test`: 213. Saves comparados por equivalência de JSON, não byte a byte do `.hg`. A branch `feat/blood-fase2` entra na `blood` com merge `--no-ff`. A Fase 3 ainda não começou.
  - LZ4: o bloco à mão `[0x11,0x41,0x01,0x00]` do teste TypeScript termina em match, sem os 5 literais finais. `pkg/lz4` recusa como Truncated. O caso Blood faz round-trip de `AAAAAA`.
  - `std.json.Value` é tratado como imutável: mutação reconstrói Object/List e clona views.
  - `slugifyTag` não tem NFD no Blood. Tabela Latin-1 e descarte de combining marks: `Íon` vira `ion`.
  - Teste Blood não aceita `needs`. Integração usa `provide { std.sys.SystemFs }` e `test_caps: [.Fs]`.
  - Fora desta fase, e por isso sem port: `tests/lib/update-mapping.test.ts`, `tests/lib/screenshots.test.ts` e `tests/lib/health.test.ts` (Fase 3); `sessionActivityLabel` em `operation-labels.test.ts` (Fase 4); `topLevelSaveFiles` e `folderNameFromFiles` de `fs-access.ts` (Não portar). Download DOM, toast de export, escrita de `document.cookie` e `isTypingTarget` ficam na interface. `archivedScreenshotUrl` já devolve `/api/screenshots/{uuid}`.
  - `apply-depth` entrou antes de ships na compilação, porque ships/MT/cargueira dependem dele; os testes de apply-depth fecharam por último.
- **2026-12-31:** Fase 3 fechada na branch `feat/blood-fase3`. Contrato em `blood/contract/` com as 21 procedures. Servidor em `blood/server/`: `127.0.0.1`, corpo padrão 1 MiB, save 64 MB, restauração 80 MB. SQLite com datas em milissegundos e JSON em TEXT, como o Prisma. Restaurar fecha o `Open`, troca o arquivo e reabre. Screenshots sobem como corpo WebP, sem multipart. Mapping baixa por `http.Client` e cai no `mapping.json` local. Redirects 307 de `/deepspace` e `/spacestation`, também em `/archive`. Os testes adiados da Fase 2 (`update-mapping`, `screenshots`, `health`) passaram. Os casos de `tests/server` passaram em Blood. `NMSITEM_SCHEMA_VERSION` continua 1. `src/` intacto. Testes HTTP usam banco temporário e `blood/data/.blood-db-path`; não abriram `data/nmsarchive.db` nem a pasta da Steam. Saves continuam comparados por equivalência de JSON. `blood check --all-errors`, `blood lint` (só advice) e `blood test --engine native`: 103 testes. `npm test`: 213.
  - RPC local em `/api/rpc/{nome}`, JSON camelCase. Sem CSRF: o blood-web recusaria `http.call` sem Origin.
  - Restauração por upload aceita bytes SQLite crus além do JSON, porque `Vec<u8>` em JSON infla o corpo.
  - HTTPS do mapping usa `tls.Unaudited`. `http.Client.Host` não traz TLS.
  - `blood build archive.server.main` foi recusado pelo `pkg/http` (`worker_violation` em `http.compile_app`). Os testes nativos e o `check` passam.
  - mtime de backup sai em RFC 3339; o JS grava ISO com milissegundos.
- **2026-12-31:** Fase 4a fechada na branch `feat/blood-fase4a`. Base da UI em `blood/ui/` e `blood/public/`. Geradores `scripts/blood-messages.ts` e `scripts/blood-icons.ts`. Galeria temporária em `blood/public/index.html` para comparar a base; o servidor da Fase 3 ainda não serve a SPA (isso fica na 4b). Prévia em `http://127.0.0.1:4180`. O Next não foi aberto porque leria `data/nmsarchive.db`. Comparação visual contra as classes e slots atuais, nos dois temas, com teclado e no celular. `NMSITEM_SCHEMA_VERSION` continua 1. `src/` intacto. `blood check --all-errors`, `blood lint` (só advice) e `blood test --engine native`: 124 testes. `npm test`: 213.
  - `cn` junta classes e não faz o merge do Tailwind. No diálogo, `sm:max-w-sm` e um `sm:max-w-lg` extra podem coexistir; a ordem do CSS decide.
  - Tailwind `flex` no `<dialog>` vence o `display:none` do UA. A regra de esconder diálogo fechado ficou fora de `@layer`. Padding, fundo e largura do chrome foram para `@layer components`, senão o CSS sem camada anulava as utilities.
  - Sheet: as classes de lado precisam ir no próprio `<dialog>`. `data-side` só no miolo não posiciona.
  - Popover nativo precisa do CSS de âncora do blood-web (`.bw-popover-root > .bw-popover`). Sem isso o menu nasce em 0,0.
  - Tooltip em CSS. Na sidebar recolhida, `overflow-visible` no conteúdo para o tip não ser cortado; o app atual porta o tooltip para o `body`.
  - O wrapper do tooltip é `inline-flex`. Dentro de uma coluna flex, o item vira `flex` e estica; `left: 50%` centrava o tip na coluna. `width: max-content` e `align-self: flex-start` mantêm o tip junto do gatilho.
  - Layout mobile da sidebar: `md:hidden` / `md:block`. O toggle usa `Subs.media("(max-width: 767px)")` para não abrir o `<dialog>` modal no desktop, onde o ancestral `display:none` ainda deixaria a página inerte.
  - `page.js`: `beforeunload` e WebP com perda, como o plano. Também `setCookie` (Blood não grava cookie) e sincroniza `html.dark` a partir de `[data-nms-theme]`. A 4b troca o tema para `data-theme`.
  - `ToastQueue` mostra título e tom, sem os ícones Lucide do `sonner.tsx`. Os SVGs já estão em `icons.blood`.
  - Fora da 4a, sem port: `SidebarInput`, `SidebarGroupAction`, `SidebarMenuAction`, `SidebarMenuSkeleton`, `SidebarMenuSub*`; itens de dropdown além de Menu/Trigger/Content/Item. Cookie da sidebar no HTML do servidor entra na 4b.
  - `blood lint` continua só advice, inclusive `swappable_str_params` em `draw_input`/`draw_textarea` e `bool_param_flag` em `draw_sidebar_menu_button`.
- **2026-12-31:** Fase 4b fechada na branch `feat/blood-fase4b`. Ilha SPA com `Subs.route` e `Cmds.navigate`. Sessão do save em memória, sem IndexedDB, apagada em todo início; o estado guarda bytes porque `std.json.Value` não é `Wire`. Pasta do jogo só pela rota local `/api/game-folder`. Casca, sidebar, trilho, card recolhível e tema com `data-theme` no `<html>`. O servidor devolve o mesmo HTML em toda rota de app e lê o cookie `sidebar_state`. Prévia estática em `http://127.0.0.1:4181` a partir de `blood/public`, porque `blood run archive.server.main` continua recusado (`worker_violation`). O Next não foi aberto. Comparação visual da casca, `/save`, `/settings`, tema claro, sidebar recolhida, trilho e celular. Corpos de arquivo, save e configurações ficam nas 4c, 4d e 4e. O menu Salvar do trilho aparece desabilitado até a 4d. `NMSITEM_SCHEMA_VERSION` continua 1. `src/` intacto. `save2.hg` comparado por equivalência de JSON. `blood check --all-errors`, `blood lint` (só advice) e `blood test --engine native`: 142 testes. `npm test`: 213.
  - `TestApp.new` não aplica `AppProps.path` como rota viva; o teste de `/save` usa `emit_route`.
  - `page.js` grava o cookie da sidebar a partir de `data-nms-sidebar`. O observador de tema só escreve `data-theme` quando o valor muda, senão o renderer entra em loop.
  - O blood-web envolve o sheet em `.bw-dialog__body`. Sem esticar esse miolo, o rodapé do trilho mobile subia.
  - `.sr-only` fora de `@layer` vencia `focus:not-sr-only`. O atalho "Ir ao conteúdo" passou a aparecer no foco depois de remover a regra duplicada; o Tailwind já emite `.sr-only`.
  - Na prévia estática, `POST /api/rpc/items.counts` responde 501 e `GET /api/game-folder` devolve HTML, então o card da pasta mostra que não achou a pasta. Isso some quando o binário do servidor puder escutar.
  - No celular, Settings ficou no rodapé da sidebar, acima de Theme. O sheet fecha no overlay: `page.js` põe `closedby="any"` no `<dialog>`, porque o callback do blood-web só alcança o miolo. Trocar de rota também fecha o menu.
- **2026-12-31:** Fase 4c fechada na branch `feat/blood-fase4c`. Arquivo em `blood/ui/`: tags, cards, grade, tabela, filtros, home agrupada, detalhe, edição, exclusão, export e ações. `tag-input` escreve chips, vírgula, ponto e vírgula e Backspace. `page.js` converte a foto e grava o cookie `nmsarchive-view` a partir de `data-nms-view`. O servidor lê esse cookie nas props da ilha. `items.update` trata string vazia como limpar foto, classe ou tipo. `companion_rank_extra` entrou no núcleo. Prévia em `http://127.0.0.1:4181` com RPC mock lendo a cópia `blood/data/nmsarchive.db` (106 itens), porque `blood run archive.server.main` continua recusado. O Next não foi aberto. Comparação visual: home em grade e tabela, naves, bases e cargueiras agrupadas, detalhe e edição de companion, menu Ações, busca e classe, tema claro e celular. `NMSITEM_SCHEMA_VERSION` continua 1. `src/` intacto. `blood check --all-errors`, `blood lint` (só advice) e `blood test --engine native`: 173 testes. `npm test`: 213.
  - `Subs.route` entrega só o caminho. Os filtros atualizam o estado local e fazem `navigate` com replace. Voltar ou avançar no histórico não relê a query.
  - A prévia estática não injeta `AppProps`, então o cookie de vista não vale no primeiro paint. O HTML da SPA sim.
  - A cópia do banco guarda `screenshotPath`, mas os arquivos WebP não estão em `blood/data/screenshots/`. Na prévia as fotos quebram.
  - Sem save aberto, Aplicar no save vai para `/save`. Com save pronto, a 4c busca o item e ainda não abre o diálogo de apply. `version-mismatch-dialog` está portado; o apply da 4d é quem o abre.
  - O badge de slot da sessão compara a seed. A sessão fica vazia até a 4d.
  - O teste nativo recusou `UseUninit` quando um `str` era interpolado duas vezes, quando `send` era chamado no loop dos chips, ou quando `menu_send` atravessava views aninhadas. A correção clona o campo, desenha o input antes dos chips com `order-1`/`order-2`, e extrai o corpo do card e da linha sem o menu.
- **2026-12-31:** Fase 4d fechada na branch `feat/blood-fase4d`. Save aberto em `blood/ui/`: dropzone com input na área toda, pasta do jogo, dashboard, moedas, grade e tabela, detalhe com setas, arquivar, apply e importar modelo, gravar e baixar. O arraste troca dois índices com ponteiro, sem teclado. O menu Salvar do trilho substitui o placeholder da 4b. Com save pronto, Aplicar no arquivo abre o diálogo da 4d. Prévia em `http://127.0.0.1:4181` com RPC mock na cópia `blood/data/nmsarchive.db` e `save2.hg` de `.others/`, porque `blood run archive.server.main` continua recusado. O Next não foi aberto. Comparação visual: dashboard vazio e carregado, pasta, dropzone, moedas, naves em grade e tabela, detalhe, arquivar, importar modelo, apply a partir do arquivo, menu Salvar, tema claro e celular. `NMSITEM_SCHEMA_VERSION` continua 1. `src/` intacto. `save2.hg` comparado por equivalência de JSON. `blood check --all-errors`, `blood lint` (só advice) e `blood test --engine native`: 198 testes. `npm test`: 213.
  - O blood-web envolve o diálogo em `.bw-dialog__body`. Sem flex e `min-height: 0`, a lista longa do apply estourava o `max-h` e o corpo não rolava.
  - O diálogo de apply e o de versão ficam na casca, porque Aplicar no save abre a partir de `/archive/...`.
  - Arquivo avulso desabilita "Salvar neste arquivo", como o menu atual. A prévia não grava na pasta da Steam.
  - Os saves em `.others/` não trazem `ExpeditionContext`. O interruptor Principal/Expedição some nesse caso; o teste cobre o desenho.
  - A cópia do banco ainda não tem os WebP em `blood/data/screenshots/`. Na prévia as fotos da grade do save quebram, como na 4c.
  - `blood/public/save2.hg` serviu só para carregar o save na prévia e foi apagado.
- **2026-12-31:** Fase 4e fechada na branch `feat/blood-fase4e`. Settings em `blood/ui/`: idioma, pasta do jogo, tags, backup, restauração, mapping e histórico. `page.js` grava o cookie `locale` a partir de `data-nms-locale`, porque o Blood não escreve cookie. Restaurar envia os bytes SQLite crus para `settings.restoreUpload` e recarrega. Prévia em `http://127.0.0.1:4181` com RPC mock na cópia `blood/data/nmsarchive.db` (107 tags), porque `blood run archive.server.main` continua recusado. O Next não foi aberto. Comparação visual: cards fechados na ordem atual, idioma com `pt-BR`, tags com busca e edição, backup vazio e toast, mapping `7.15.2.1`, histórico, tema claro e celular. `NMSITEM_SCHEMA_VERSION` continua 1. `src/` intacto. `blood check --all-errors`, `blood lint` (só advice) e `blood test --engine native`: 208 testes. `npm test`: 213.
  - O catálogo continua só `pt-BR`. Trocar o idioma atualiza o estado e o cookie; não há outro texto para recarregar.
  - A prévia lista tags e o histórico da cópia, mas não grava backup real nem muta tags. Criar, renomear e apagar tag ficam no código da ilha e nos testes de desenho.
  - `priv` vale no namespace inteiro: helpers de toast da Settings precisaram de prefixo `settings_`.
- **2026-12-31:** Fase 5 começou na branch `feat/blood-fase5`. O binário do servidor passou a compilar: `http.Client.Host` trazia `PoolTasks`, e com o pool ligado `http.serve_with` recusava o `App` (`worker_violation` em `http.compile_app`). O `main` agora usa `std.sys.Host`, `http.DnsLookup` e `http.ClientFetch`, sem pool. Docker em `blood/Dockerfile` e `blood/docker-compose.yml`: Debian Trixie, Blood 0.0.28, usuário 1000, host `127.0.0.1:3000`, healthcheck em `/api/health`. Dentro do container o processo escuta `0.0.0.0` para o publish do Docker; no host continua só loopback. A imagem não vê a pasta da Steam. Cópias em `blood/data/`: banco (106 itens), 111 screenshots, mapping e os saves de `.others/`. O banco original ficou em `journal_mode=delete` e com o mesmo SHA-256. `save2.hg` regravado pelo port em `blood/data/saves/save2-blood.hg`, JSON equivalente ao original. Falta carregar esse arquivo no jogo. O uso no dia a dia, a atualização de docs, a remoção do Next e o merge na `main` ficam para depois desse teste. `NMSITEM_SCHEMA_VERSION` continua 1. `src/` intacto. `blood check --all-errors`, `blood lint` (só advice) e `blood test --engine native`: 210 testes. `npm test`: 213.
  - Compose do port: `cd blood && DOCKER_UID=$(id -u) DOCKER_GID=$(id -g) docker compose up --build`. Volume `./data` aponta para `blood/data/`, não para `data/`.
  - Sem BuildKit nesta máquina o `docker compose build` cai no builder clássico e mesmo assim conclui.
  - O tarball do Blood 0.0.28 traz o binário na raiz, não em `bin/`.
- **2026-12-31:** `feat/blood-fase5` entra na `blood` com merge `--no-ff`. O port está no ponto do seu teste: carregar `blood/data/saves/save2-blood.hg` no jogo e usar o app no dia a dia. O Next continua oficial e disponível. A imagem Docker não vê a pasta da Steam; gravar no save do jogo pede o processo nesta máquina. Docs, remoção do Next e merge da `blood` na `main` esperam esse teste.
