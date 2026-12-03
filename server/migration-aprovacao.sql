USE medusa;

ALTER TABLE usuario
  ADD COLUMN papel ENUM('usuario', 'admin') NOT NULL DEFAULT 'usuario',
  ADD COLUMN status_cadastro
    ENUM('pendente', 'em_analise', 'aprovado', 'rejeitado')
    NOT NULL DEFAULT 'pendente',
  ADD COLUMN dados_app JSON NULL;

CREATE TABLE solicitacoes_aprovacao (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  status ENUM('em_analise', 'aprovado', 'rejeitado')
    NOT NULL DEFAULT 'em_analise',
  solicitada_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  analisada_em TIMESTAMP NULL,
  analisada_por INT UNSIGNED NULL,
  motivo VARCHAR(500) NULL,
  CONSTRAINT fk_solicitacao_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE,
  CONSTRAINT fk_solicitacao_admin
    FOREIGN KEY (analisada_por) REFERENCES usuario(id) ON DELETE SET NULL,
  INDEX idx_solicitacao_status_data (status, solicitada_em),
  INDEX idx_solicitacao_usuario (usuario_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE auditoria_aprovacao (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  solicitacao_id BIGINT UNSIGNED NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  administrador_id INT UNSIGNED NOT NULL,
  decisao ENUM('aprovado', 'rejeitado') NOT NULL,
  motivo VARCHAR(500) NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_auditoria_solicitacao
    FOREIGN KEY (solicitacao_id) REFERENCES solicitacoes_aprovacao(id),
  CONSTRAINT fk_auditoria_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuario(id),
  CONSTRAINT fk_auditoria_admin
    FOREIGN KEY (administrador_id) REFERENCES usuario(id),
  INDEX idx_auditoria_usuario (usuario_id, criado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
