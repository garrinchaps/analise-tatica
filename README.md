# FormationLab — laboratório de formações no futebol

Um planejador visual, leve e instalável para desenhar formações, mover jogadores e comparar ocupação espacial de duas equipes.

## MVP atual

- Campo interativo com duas equipes e 11 jogadores por estrutura.
- Formações iniciais: 4-3-3, 4-2-3-1, 3-5-2, 4-4-2 e 4-1-4-1.
- Jogadores podem ser arrastados com mouse ou toque; teclas direcionais também funcionam.
- Métricas geométricas: largura, profundidade, distribuição por setores e linhas.
- Observações e pontos para conferência derivados somente das coordenadas desenhadas.
- Comparação de ocupação das duas equipes.
- Salvamento local no navegador e suporte offline após o primeiro carregamento.
- Sem login, servidor, banco remoto, API externa, analytics ou custo de IA.

## Executar localmente

É um site estático. Pode ser servido por qualquer servidor HTTP local. Com Python:

\`\`\`bash
python -m http.server 8000
\`\`\`

Abra \`http://localhost:8000\`.

Para instalar dependências de teste (nenhuma dependência externa é necessária), use Node.js 20 ou superior:

\`\`\`bash
npm test
\`\`\`

## Publicação

O app é compatível com hospedagem estática. Para manter o custo incremental em R$ 0, publicar inicialmente somente em um plano gratuito, conferindo limites, disponibilidade regional e política de uso antes da implantação. Não há domínio personalizado contratado.

## Limites importantes

Este MVP analisa a geometria do desenho posicional. Ele **não**:
- analisa vídeo ou eventos de partidas;
- detecta automaticamente funções ou movimentos reais;
- comprova vulnerabilidades táticas a partir de uma formação estática;
- prevê resultados ou probabilidades de vitória.

As observações devem ser entendidas como perguntas e hipóteses para discussão, não como conclusões sobre o desempenho de uma equipe.

## Privacidade

Os nomes e ajustes ficam em \`localStorage\` no navegador do usuário. O código atual não os envia a um servidor. Limpar os dados do navegador apaga as formações personalizadas.

## Desenvolvimento

Leia primeiro [AGENTS.md](./AGENTS.md), [o briefing do produto](./docs/PRODUCT_BRIEF.md), [a política de custo e privacidade](./docs/ZERO_COST_AND_PRIVACY.md) e [o registro de decisões](./docs/DECISION_LOG.md).

O trabalho está em desenvolvimento numa branch separada. Não faça alterações diretas em \`main\` nem no Tactical Intelligence Lab.
