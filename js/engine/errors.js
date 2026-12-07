// Erros didáticos do runtime. Não são exceções de Python: são falhas da simulação.
export class DidacticError extends Error {
  constructor(kind, message, details = {}) {
    super(message);
    this.name = 'DidacticError';
    this.kind = kind;
    this.details = details;
    this.frames = null;
  }
}

// Exceção levantada por um método de modelo (raise). Carrega a instância no heap.
export class DidacticException extends Error {
  constructor(className, message, objectId) {
    super(message);
    this.name = 'DidacticException';
    this.className = className;
    this.objectId = objectId;
    this.frames = null;
  }
}

export const ERROR_LABELS = {
  attribute: 'Erro de atributo',
  type: 'Erro de tipo',
  runtime: 'Erro de runtime',
  permission: 'Acesso não permitido',
  collected: 'Objeto coletado',
  mro: 'Hierarquia inconsistente',
  exception: 'Exceção didática'
};
