CREATE DATABASE IF NOT EXISTS medusa
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_unicode_ci;

USE medusa;

CREATE TABLE IF NOT EXISTS usuario (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(255) NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL,
    foto_caminho VARCHAR(255) NULL,
    papel VARCHAR(20) NOT NULL DEFAULT 'usuario',
    status_cadastro VARCHAR(20) NOT NULL DEFAULT 'pendente',
    dados_app JSON NULL,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rotas_salvas (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT UNSIGNED NOT NULL,
    rotulo VARCHAR(100) NOT NULL,
    descricao VARCHAR(255) NULL,
    ativa TINYINT(1) DEFAULT 1,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_rotas_salvas_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id)
        ON DELETE CASCADE,
    INDEX idx_rotas_salvas_usuario (usuario_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rotas_aprendidas (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NULL,
    descricao VARCHAR(255) NULL,
    segura TINYINT(1) DEFAULT NULL,
    recomendada TINYINT(1) DEFAULT NULL,
    perigosa TINYINT(1) DEFAULT NULL,
    qtd_usos INT UNSIGNED DEFAULT 0,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_rotas_aprendidas_segura (segura),
    INDEX idx_rotas_aprendidas_recomendada (recomendada),
    INDEX idx_rotas_aprendidas_perigosa (perigosa)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pontos_rota (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    rota_id INT UNSIGNED NOT NULL,
    tipo_rota ENUM('salva', 'aprendida') NOT NULL,
    posicao INT UNSIGNED NOT NULL,
    latitude DECIMAL(9,6) NOT NULL,
    longitude DECIMAL(9,6) NOT NULL,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_pontos_rota_rota (rota_id, tipo_rota, posicao)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS avaliacoes_seguranca_rota (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT UNSIGNED NOT NULL,
    rota_aprendida_id INT UNSIGNED NOT NULL,
    segura TINYINT(1) NOT NULL,
    recomendada TINYINT(1) DEFAULT NULL,
    perigosa TINYINT(1) DEFAULT NULL,
    comentario VARCHAR(255) NULL,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_avaliacoes_seguranca_rota_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_avaliacoes_seguranca_rota_rota_aprendida
        FOREIGN KEY (rota_aprendida_id)
        REFERENCES rotas_aprendidas(id)
        ON DELETE CASCADE,
    UNIQUE KEY uq_usuario_rota_aprendida (usuario_id, rota_aprendida_id),
    INDEX idx_avaliacoes_seguranca_rota_rota_aprendida (rota_aprendida_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS uso_rota_aprendida (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT UNSIGNED NOT NULL,
    rota_aprendida_id INT UNSIGNED NOT NULL,
    usado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_uso_rota_aprendida_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_uso_rota_aprendida_rota_aprendida
        FOREIGN KEY (rota_aprendida_id)
        REFERENCES rotas_aprendidas(id)
        ON DELETE CASCADE,
    INDEX idx_uso_rota_aprendida_rota_aprendida (rota_aprendida_id, usado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS solicitacoes_aprovacao (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT UNSIGNED NOT NULL,
    status ENUM('em_analise', 'aprovado', 'rejeitado')
        NOT NULL DEFAULT 'em_analise',
    solicitada_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    consentimento_documentos_em TIMESTAMP NULL DEFAULT NULL,
    analisada_em TIMESTAMP NULL DEFAULT NULL,
    analisada_por INT UNSIGNED NULL,
    motivo VARCHAR(500) NULL,
    CONSTRAINT fk_solicitacoes_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_solicitacoes_administrador
        FOREIGN KEY (analisada_por)
        REFERENCES usuario(id)
        ON DELETE SET NULL,
    INDEX idx_solicitacoes_status (status),
    INDEX idx_solicitacoes_usuario (usuario_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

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

CREATE TABLE IF NOT EXISTS auditoria_aprovacao (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    solicitacao_id INT UNSIGNED NOT NULL,
    usuario_id INT UNSIGNED NOT NULL,
    administrador_id INT UNSIGNED NOT NULL,
    decisao ENUM('aprovado', 'rejeitado') NOT NULL,
    motivo VARCHAR(500) NULL,
    criada_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_auditoria_solicitacao
        FOREIGN KEY (solicitacao_id)
        REFERENCES solicitacoes_aprovacao(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_auditoria_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_auditoria_administrador
        FOREIGN KEY (administrador_id)
        REFERENCES usuario(id)
        ON DELETE CASCADE,
    INDEX idx_auditoria_usuario (usuario_id),
    INDEX idx_auditoria_administrador (administrador_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SHOW TABLES;
DESCRIBE usuario;
DESCRIBE solicitacoes_aprovacao;
DESCRIBE documentos_aprovacao;
