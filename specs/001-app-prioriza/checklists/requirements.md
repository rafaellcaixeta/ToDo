# Specification Quality Checklist: Prioriza — MVP Completo

**Purpose**: Validar completude e qualidade da especificação antes de avançar para o planejamento
**Created**: 2026-06-08
**Feature**: [spec.md](../spec.md)

---

## Content Quality

- [x] Sem detalhes de implementação (linguagens, frameworks, APIs)
- [x] Focado em valor para o usuário e necessidades de negócio
- [x] Escrito para stakeholders não técnicos
- [x] Todas as seções obrigatórias preenchidas

## Requirement Completeness

- [x] Nenhum marcador [NEEDS CLARIFICATION] permanece
- [x] Todos os requisitos são testáveis e sem ambiguidade
- [x] Critérios de sucesso são mensuráveis
- [x] Critérios de sucesso são agnósticos de tecnologia (sem detalhes de implementação)
- [x] Todos os cenários de aceitação estão definidos
- [x] Edge cases identificados
- [x] Escopo claramente delimitado
- [x] Dependências e premissas identificadas

## Feature Readiness

- [x] Todos os requisitos funcionais têm critérios de aceitação claros
- [x] User stories cobrem os fluxos primários
- [x] Feature atende aos outcomes mensuráveis definidos nos Critérios de Sucesso
- [x] Nenhum detalhe de implementação vaza para a especificação

---

## Resumo da Validação

| Área | Status | Observações |
|---|---|---|
| Autenticação | Aprovado | RF-001 a RF-014 — 14 requisitos, todos em padrão EARS |
| CRUD de Tarefas | Aprovado | RF-015 a RF-022 — 8 requisitos, todos verificáveis |
| Prioridade e Status | Aprovado | RF-023 a RF-025 — 3 requisitos com representação visual especificada |
| Filtro e Busca | Aprovado | RF-026 a RF-031 — 6 requisitos incluindo estados vazios |
| User Stories | Aprovado | 5 histórias (P1 e P2) com cenários Given/When/Then |
| Success Criteria | Aprovado | 9 critérios mensuráveis e agnósticos de tecnologia |
| Edge Cases | Aprovado | 5 casos de borda documentados |

## Cobertura de Requisitos

| # | Requisito | User Story Vinculada | Testável |
|---|---|---|---|
| RF-001 | Tela de Login como ponto de entrada não autenticado | US-2 (Login) | Sim |
| RF-002 | Navegar para Criar Conta a partir do Login | US-1 (Criar Conta) | Sim |
| RF-003 | Criar conta com dados válidos | US-1, Cenário 1 | Sim |
| RF-004 | Bloquear e-mail duplicado | US-1, Cenário 2 | Sim |
| RF-005 | Validar tamanho mínimo de senha | US-1, Cenário 3 | Sim |
| RF-006 | Validar complexidade de senha | US-1, Cenário 4 | Sim |
| RF-007 | Validar confirmação de senha | US-1, Cenário 5 | Sim |
| RF-008 | Validar formato de e-mail | US-1, Cenário 6 | Sim |
| RF-009 | Validar nome obrigatório | US-1, Cenário 7 | Sim |
| RF-010 | Login com credenciais válidas | US-2, Cenário 1 | Sim |
| RF-011 | Bloquear credenciais incorretas | US-2, Cenários 2-3 | Sim |
| RF-012 | Validar campos vazios no login | US-2, Cenário 4 | Sim |
| RF-013 | Manter sessão entre reabertas | US-2, Cenário 5 | Sim |
| RF-014 | Hash obrigatório de senhas | US-1 (segurança) | Sim |
| RF-015 | Botão + abre tela de Criar Tarefa | US-3, Cenário 1 | Sim |
| RF-016 | Bloquear tarefa sem título | US-3, Cenário 3 | Sim |
| RF-017 | Prioridade padrão "Média" | US-3, Cenário 2 | Sim |
| RF-018 | Nova tarefa aparece no topo da lista | US-3, Cenário 2 | Sim |
| RF-019 | Card abre tela de Editar Tarefa | US-3, Cenário 4 | Sim |
| RF-020 | Persistir alterações de edição | US-3, Cenário 5 | Sim |
| RF-021 | Excluir tarefa com confirmação | US-3, Cenário 6 | Sim |
| RF-022 | Cancelar descarta alterações | US-3, Cenário 7 | Sim |
| RF-023 | Três níveis de prioridade | US-3 (campo) | Sim |
| RF-024 | Marcar tarefa como concluída | US-4, Cenários 1 e 3 | Sim |
| RF-025 | Desfazer conclusão | US-4, Cenários 2 e 4 | Sim |
| RF-026 | Filtro "Pendentes" | US-5, Cenário 1 | Sim |
| RF-027 | Filtro "Concluídas" | US-5, Cenário 2 | Sim |
| RF-028 | Filtro "Todas" | US-5, Cenário 3 | Sim |
| RF-029 | Busca por título (case insensitive) | US-5, Cenário 4 | Sim |
| RF-030 | Mensagem de lista vazia pós-filtro | US-5, Cenário 5 | Sim |
| RF-031 | Mensagem de lista vazia sem tarefas | Edge Cases | Sim |

---

## Notes

- **31 requisitos funcionais** seguem o padrão EARS (Event-driven, State-driven, Unwanted-behavior).
- **5 user stories** cobrem todos os módulos: Autenticação (P1), CRUD de Tarefas (P1), Status (P2), Filtro/Busca (P2).
- **9 critérios de sucesso** são mensuráveis com valores concretos (tempo, percentual, comportamento verificável).
- Especificação validada em **2026-06-08** — pronta para `/speckit-plan`.
