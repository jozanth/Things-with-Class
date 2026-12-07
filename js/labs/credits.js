export const credits = {
  author: 'Prof. Dr. Dilermando Piva Jr.',
  work: 'Python: Orientação a Objetos',
  adaptation:
    'Os exemplos didáticos foram reescritos para Python 3 e adaptados para este laboratório interativo. ' +
    'O material original não é distribuído, exibido para download ou incorporado ao site.',
  disclaimer:
    'Este é um projeto didático independente, sem vínculo oficial com o autor ou com a instituição de origem.',
  repository: 'https://github.com/jozanth/Things-with-Class'
};

export const python2Notes = [
  'print era um comando no Python 2; no Python 3 ele é uma função: print("texto").',
  'raw_input() foi substituído por input() no Python 3.',
  'A captura de exceção usava except Erro, e: no Python 2; no Python 3 usa-se except Erro as e:.',
  'Comparações podiam passar por __cmp__; no Python 3 o comum é implementar __eq__ e __lt__.',
  'Classes old-style deixaram de existir no Python 3; todas as classes usam a MRO C3.'
];
