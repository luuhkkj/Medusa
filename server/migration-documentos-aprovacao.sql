USE medusa;

ALTER TABLE solicitacoes_aprovacao
  ADD COLUMN consentimento_documentos_em TIMESTAMP NULL;

CREATE TABLE documentos_aprovacao (
  solicitacao_id BIGINT UNSIGNED PRIMARY KEY,
  rosto MEDIUMBLOB NOT NULL,
  documento_frente MEDIUMBLOB NOT NULL,
  documento_verso MEDIUMBLOB NOT NULL,
  CONSTRAINT fk_documentos_aprovacao_solicitacao
    FOREIGN KEY (solicitacao_id)
    REFERENCES solicitacoes_aprovacao(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
