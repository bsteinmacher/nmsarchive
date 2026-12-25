# Settings

Blocos em cards retráteis que começam fechados. O cabeçalho inteiro abre e fecha. Settings fica na sidebar, acima de Theme.

## O que tem

- Tags: criar, renomear e apagar, com confirmação na exclusão.
- Pasta do jogo e backup do arquivo pessoal.
- Compatibilidade com o jogo, com a versão e o botão Atualizar.
- Histórico permanente de operações. A coluna da sessão, no save aberto, não é este histórico.
- Idioma. O seletor fica no rodapé da sidebar, abaixo do tema. Locales: `pt-BR`, `en-US`, `es-419`.

## Arquivos

- `src/app/settings/page.tsx`
- `src/components/settings/tags-panel.tsx`
- `src/components/layout/collapsible-card.tsx`
- `src/i18n/locales.ts`
- `src/components/layout/locale-menu.tsx`

## Testes

`tests/server/archive.test.ts` cobre criar tag. Não há teste de interface do seletor de idioma.
