
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const mysql = require('mysql2/promise');

let maxAllowedPacketBytes;

function assertDatabaseConfiguration() {
  const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
  const missing = required.filter(name => process.env[name] === undefined);

  if (missing.length > 0) {
    throw new Error(
      `Configuração do MySQL ausente: ${missing.join(', ')}.`,
    );
  }
}

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
});

async function ensureAccountVerificationSchema() {
  const [columns] = await pool.execute(
    `SELECT COLUMN_NAME, COLUMN_TYPE
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'solicitacoes_aprovacao'
       AND COLUMN_NAME IN ('id', 'consentimento_documentos_em')`,
  );

  const idColumn = columns.find(column => column.COLUMN_NAME === 'id');

  if (!idColumn) {
    throw new Error(
      'A tabela solicitacoes_aprovacao não existe ou não possui a coluna id. '
      + 'Inicialize primeiro o esquema do banco Medusa.',
    );
  }

  const idTypeMatch = String(idColumn.COLUMN_TYPE)
    .toLowerCase()
    .match(/^(int|bigint)(?:\(\d+\))? unsigned$/);

  if (!idTypeMatch) {
    throw new Error(
      `Tipo inesperado para solicitacoes_aprovacao.id: ${idColumn.COLUMN_TYPE}.`,
    );
  }

  const idType = `${idTypeMatch[1]} unsigned`;

  if (!columns.some(
    column => column.COLUMN_NAME === 'consentimento_documentos_em',
  )) {
    await pool.query(
      `ALTER TABLE solicitacoes_aprovacao
       ADD COLUMN consentimento_documentos_em TIMESTAMP NULL DEFAULT NULL`,
    );
  }

  await pool.query(
    `CREATE TABLE IF NOT EXISTS documentos_aprovacao (
       solicitacao_id ${idType} PRIMARY KEY,
       rosto MEDIUMBLOB NOT NULL,
       documento_frente MEDIUMBLOB NOT NULL,
       documento_verso MEDIUMBLOB NOT NULL,
       CONSTRAINT fk_documentos_aprovacao_solicitacao
         FOREIGN KEY (solicitacao_id)
         REFERENCES solicitacoes_aprovacao(id)
         ON DELETE CASCADE
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  );

  const [emailColumns] = await pool.execute(
    `SELECT IS_NULLABLE
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'usuario'
       AND COLUMN_NAME = 'email'`,
  );

  if (emailColumns.length === 0) {
    throw new Error('A tabela usuario não possui a coluna email.');
  }

  if (emailColumns[0].IS_NULLABLE !== 'YES') {
    await pool.query(
      'ALTER TABLE usuario MODIFY COLUMN email VARCHAR(255) NULL',
    );
  }

  await pool.query(
    `UPDATE usuario AS u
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
       )`,
  );

  const [serverSettings] = await pool.query(
    'SELECT @@max_allowed_packet AS maxAllowedPacket',
  );

  maxAllowedPacketBytes = Number(serverSettings[0]?.maxAllowedPacket);

  if (
    !Number.isSafeInteger(maxAllowedPacketBytes)
    || maxAllowedPacketBytes <= 0
  ) {
    throw new Error(
      'Não foi possível determinar o limite max_allowed_packet do MySQL.',
    );
  }

  console.log(
    `[MySQL] max_allowed_packet: ${(maxAllowedPacketBytes / 1024 / 1024).toFixed(2)} MB`,
  );
}

function getMaxAllowedPacketBytes() {
  if (!maxAllowedPacketBytes) {
    throw new Error('O banco MySQL ainda não foi inicializado.');
  }

  return maxAllowedPacketBytes;
}

module.exports = {
  pool,
  assertDatabaseConfiguration,
  ensureAccountVerificationSchema,
  getMaxAllowedPacketBytes,
};
