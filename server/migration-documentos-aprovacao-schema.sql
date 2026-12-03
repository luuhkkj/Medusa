USE medusa;

-- Execute uma unica vez em bancos criados com o esquema SQL enviado.
ALTER TABLE usuario
  MODIFY COLUMN email VARCHAR(255) NULL;

ALTER TABLE solicitacoes_aprovacao
  ADD COLUMN consentimento_documentos_em TIMESTAMP NULL DEFAULT NULL;

CREATE TABLE IF NOT EXISTS documentos_aprovacao (
  solicitacao_id INT UNSIGNED PRIMARY KEY,
  rosto MEDIUMBLOB NOT NULL,
  documento_frente MEDIUMBLOB NOT NULL,
  documento_verso MEDIUMBLOB NOT NULL,
  CONSTRAINT fk_documentos_aprovacao_solicitacao
    FOREIGN KEY (solicitacao_id)
    REFERENCES solicitacoes_aprovacao(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

UPDATE usuario AS u
SET email = NULL
WHERE u.email IS NOT NULL
  AND (
    u.status_cadastro = 'rejeitado'
    OR (
      u.status_cadastro = 'pendente'
      AND NOT EXISTS (
        SELECT 1
        FROM solicitacoes_aprovacao AS s
        WHERE s.usuario_id = u.id
      )
    )
  );
