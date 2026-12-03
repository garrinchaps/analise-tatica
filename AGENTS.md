# Instruções para agentes — FormationLab

## Objetivo do produto
Construir um planejador visual de formações de futebol, simples, rápido, acessível e utilizável em celular. O MVP atual é um PWA estático, sem servidor, conta ou API externa.

## Limites e integridade
- Nunca modificar o repositório `garrinchaps/tactical-intelligence-lab`.
- Trabalhar em branches próprias; não escrever diretamente em `main`.
- Não publicar segredos, tokens, dados pessoais ou arquivos de banco.
- Custo incremental obrigatório: R$ 0. Não habilitar serviços pagos, créditos extras, overages, cartões ou trials que possam cobrar.
- Não adicionar dependências desnecessárias, trackers, anúncios ou chamadas remotas.
- Não alegar que métricas geométricas provam comportamento de jogo.
- Toda análise deve informar suas premissas e limites.
- Preservar os dados do usuário no dispositivo; não enviá-los a terceiros.

## Processo
1. Ler README e docs antes de editar.
2. Abrir uma issue para mudanças com impacto de produto.
3. Criar branch isolada.
4. Escrever testes para regras analíticas.
5. Executar `npm test` (não há dependências externas).
6. Abrir PR com resumo, testes, riscos e imagens quando a UI mudar.
7. Não fazer merge nem publicar deploy automaticamente sem confirmação do proprietário.

## Colaboração entre IAs
- Cada agente deve assinar suas contribuições no comentário/PR, indicando o que realmente executou.
- Revisores devem apontar evidências, casos-limite e testes; não apenas aprovar.
- Nunca fingir que outra IA revisou ou participou.
- Em divergências, registrar alternativas, evidências e decisão em `docs/DECISION_LOG.md`.
