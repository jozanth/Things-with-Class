# Tasks

## 1. Scaffold e harness de testes

- [x] 1.1 Criar a estrutura raiz (`index.html`, `tests.html`, `css/`, `js/engine/`, `js/labs/`, `js/ui/`) e verificar que o shell da aplicação abre em um servidor estático local
- [x] 1.2 Criar os tokens visuais base (papel quadriculado, tipografia local, cores claro/escuro) e verificar a renderização em 360 px e 1440 px sem rolagem horizontal
- [x] 1.3 Implementar o harness de `tests.html` com registro de suítes, execução individual, resumo e detalhes de falha; verificar com um teste de exemplo que passa e outro que falha de propósito
- [x] 1.4 Criar o README inicial com descrição, instruções de servidor estático local e placeholder do link publicado; verificar que os comandos documentados funcionam
- [x] 1.5 Criar `.gitignore` com `POO_material.pdf` e `POO_material.pdf:Zone.Identifier`; verificar que as duas entradas estão presentes e que o PDF não será rastreado

## 2. Runtime: modelo de objetos

- [x] 2.1 Implementar `Runtime` com classes, instâncias, heap, globais e despacho das ações `instantiate`, `call`, `get`, `set`, `delete`, `assign`, `alias` e `log`; verificar com testes de instanciação, chamada e leitura/escrita
- [x] 2.2 Implementar resolução de atributos com sombreamento de instância sobre classe e atributos de classe compartilhados; verificar que alterar uma instância não altera as demais
- [x] 2.3 Implementar visibilidade: name mangling para `__`, aviso para `_`, bloqueio de acesso privado externo e permissão interna; verificar os três cenários em testes
- [x] 2.4 Implementar properties com getter/setter e validação; verificar leitura, escrita ajustada, escrita rejeitada e property sem setter
- [x] 2.5 Implementar snapshots serializáveis com classes, heap, globais, referências, pilha e passo; verificar que restaurar e reaplicar a mesma sequência produz o mesmo snapshot
- [x] 2.6 Garantir isolamento de runtime por cenário/teste e identidade estável de instâncias; verificar que dois testes não compartilham heap nem contadores
- [x] 2.7 Documentar o modelo de ações no README e verificar que os nomes documentados coincidem com os usados pelo runtime

## 3. Runtime: semântica avançada

- [x] 3.1 Implementar MRO C3, detecção de hierarquia inconsistente e `super()` a partir da classe atual; verificar herança simples, diamante e chamada encadeada
- [x] 3.2 Implementar protocolos `__str__`, `__repr__`, `__eq__`, `__lt__`, `__add__` e `__len__` com eventos de protocolo; verificar cada operador em testes
- [x] 3.3 Implementar exceções customizadas, `raise`, `tryCall`, captura por classe/superclasse, `finally`, desempilhamento e erro não capturado; verificar os cenários da estação 7
- [x] 3.4 Implementar coleta por marcação a partir de globais, pilha, atributos de classe e referências aninhadas, mantendo contagem de referências para exibição; verificar alias, ciclo e última referência
- [x] 3.5 Implementar built-ins didáticos `type`, `dir`, `len`, métodos de string, lista e dicionário; verificar que `append()` muta e retorna `None`, e que código fora do conjunto é rejeitado
- [x] 3.6 Padronizar mensagens em pt-BR para erro de atributo, tipo, runtime e exceção; verificar que nenhuma mensagem interna vaza detalhes irrelevantes

## 4. Modelos didáticos e definições de conteúdo

- [x] 4.1 Implementar os modelos `Automovel`, `Pessoa`, `Fone`, `Veiculo`, `Carro`, `Caminhao`, `Corredor`, `Aluno`, `Garagem`, `Exception`, `SaldoInsuficienteError` e `Conta`, com fonte, linhas e comportamento; verificar os exemplos de cada modelo em testes
- [x] 4.2 Implementar as sete definições de estação com objetivo, cenário inicial, controles, missão, critério de conclusão e notas de Python 2; verificar que cada estação carrega os metadados esperados
- [x] 4.3 Definir o conjunto curado de classes e as missões da bancada livre; verificar que apenas esse conjunto aparece e que cada missão valida o estado correto
- [x] 4.4 Documentar no README o mapa estações/modelos e a modernização para Python 3; verificar que os nomes citados coincidem com o código

## 5. Bancada visual

- [x] 5.1 Implementar o roteador hash e o shell com estações, bancada, glossário, “Sobre” e testes; verificar links diretos, recarregamento e histórico do navegador
- [x] 5.2 Implementar o mapa de código com números de linha, anotações, destaque da linha ativa e modo somente leitura; verificar que uma ação destaca a linha correta e que a edição é bloqueada
- [x] 5.3 Implementar o inspector com globais, heap, atributos, aliases, contagens de referência, MRO, pilha e marcação de coletados; verificar a atualização após cada ação
- [x] 5.4 Implementar os controles guiados de instanciar, chamar, ler, definir, remover, coletar e tentar chamada; verificar cada ação, validação de argumentos e reinício
- [x] 5.5 Implementar o trace cronológico com filtro e seleção de evento; verificar que selecionar um evento mostra o estado correspondente e que o replay é determinístico
- [x] 5.6 Implementar o feedback de sucesso, aviso e erro, incluindo painel de exceção e aviso de membro protegido; verificar os quatro cenários em tela
- [x] 5.7 Implementar o tema claro/escuro com persistência e preferência do sistema; verificar alternância, recarregamento e `prefers-color-scheme`
- [x] 5.8 Implementar acessibilidade: foco visível, navegação por teclado, headings, rótulos ARIA, `aria-live` no trace e `prefers-reduced-motion`; verificar com Tab/Shift+Tab, leitor de tela e movimento reduzido
- [x] 5.9 Ajustar o layout responsivo para 360 px, tablet e 1440 px; verificar ausência de rolagem horizontal e de saltos de layout durante ações
- [x] 5.10 Documentar os controles da bancada no README; verificar que o texto corresponde aos rótulos da interface

## 6. Estações, missões e progresso

- [x] 6.1 Integrar as sete estações aos modelos e ao runtime; verificar que cada missão pode ser concluída e que o reinício restaura o cenário
- [x] 6.2 Integrar a bancada livre aos modelos curados; verificar um experimento completo com instância, método, alias e coleta
- [x] 6.3 Implementar progresso local versionado e botão de reinício; verificar persistência após recarregar e limpeza após reiniciar
- [x] 6.4 Implementar o glossário e a página “Sobre” com termos e créditos; verificar abertura dos verbetes e a presença do crédito ao autor
- [x] 6.5 Criar testes de cenário para as sete estações e para a bancada; verificar que todos passam em `tests.html`
- [x] 6.6 Documentar no README o progresso, o glossário e as missões; verificar que o texto corresponde ao comportamento observado

## 7. PWA e offline

- [x] 7.1 Criar `manifest.webmanifest`, ícones locais e metatags; verificar que o manifest é lido e que não há requisições externas
- [x] 7.2 Implementar `sw.js` com cache versionada, pré-cache do shell, cache-first para assets, fallback de navegação e limpeza de caches antigos; verificar recarregamento offline e atualização de versão
- [x] 7.3 Criar `404.html` e `.nojekyll`; verificar fallback de rota e publicação em subpasta
- [x] 7.4 Documentar o funcionamento offline e a atualização no README; verificar que as instruções correspondem ao service worker

## 8. Docker e nginx

- [x] 8.1 Criar `Dockerfile` com `nginx:alpine` copiando os arquivos estáticos; verificar que a imagem constrói sem etapa de build
- [x] 8.2 Criar `nginx.conf` com fallback para `index.html`, tipos MIME e cache adequado; verificar rotas, assets e `tests.html`
- [ ] 8.3 Criar `docker-compose.yml` publicando a porta 8080; verificar `wsl docker compose up -d` e acesso à aplicação
- [ ] 8.4 Executar a página de testes no container; verificar que o resultado é o mesmo do servidor local
- [x] 8.5 Documentar os comandos Docker no README; verificar que os comandos funcionam como escritos

## 9. Repositório, créditos e licença

- [x] 9.1 Confirmar que `.gitignore` exclui o PDF e o `Zone.Identifier`; verificar `git status` sem esses arquivos após inicializar o repositório
- [x] 9.2 Finalizar o README com link direto no topo, aviso de que não precisa clonar/instalar, créditos, nota de adaptação e seção de licença; verificar cada item
- [x] 9.3 Criar `LICENSE` MIT com crédito ao conteúdo; verificar que o texto e o ano estão corretos
- [x] 9.4 Verificar que “Sobre”, README e site não oferecem download do PDF e que o crédito ao Prof. Dr. Dilermando Piva Jr. e à obra está presente
- [ ] 9.5 Verificar que o PDF não é servido pelo site nem pelo container e que uma URL direta para ele não entrega o arquivo

## 10. Integração e publicação

- [ ] 10.1 Servir a aplicação em `/Things-with-Class/` e percorrer as sete estações, a bancada, o glossário, “Sobre” e os testes; verificar ausência de erros no console
- [ ] 10.2 Testar o modo offline no servidor que simula o Pages; verificar recarregamento e navegação após o primeiro carregamento
- [ ] 10.3 Executar o smoke test completo no container; verificar que aplicação, testes e rotas se comportam como no servidor local
- [ ] 10.4 Inicializar o repositório git, commitar a versão validada e enviar para `main`; verificar que o push conclui
- [ ] 10.5 Habilitar o GitHub Pages em `main`/raiz e verificar a URL `https://jozanth.github.io/Things-with-Class/`
- [ ] 10.6 Verificar o link do README, a página de testes, o modo offline e o 404 do PDF na URL publicada

## Workflow follow-up

- Arquivar a change depois que a implementação e a verificação forem aprovadas.
- Verificar a spec principal criada pelo archive e confirmar que as sete estações, o runtime e a entrega continuam cobertos.
