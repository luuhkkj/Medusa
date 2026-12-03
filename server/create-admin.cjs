const { randomBytes, scryptSync } = require('node:crypto');
const { pool, assertDatabaseConfiguration } = require('./database.cjs');

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

async function main() {
  assertDatabaseConfiguration();

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password || password.length < 12 || password.length > 128) {
    throw new Error(
      'Defina ADMIN_EMAIL e ADMIN_PASSWORD (entre 12 e 128 caracteres) no .env.',
    );
  }

  const [existing] = await pool.execute(
    'SELECT id FROM usuario WHERE email = ? LIMIT 1',
    [email],
  );

  if (existing.length > 0) {
    throw new Error(
      'Esse e-mail já existe. Use outro e-mail para criar o administrador inicial.',
    );
  }

  await pool.execute(
    `INSERT INTO usuario
      (nome, email, senha_hash, papel, status_cadastro, dados_app)
     VALUES (?, ?, ?, 'admin', 'aprovado', JSON_OBJECT())`,
    ['Administrador Medusa', email, hashPassword(password)],
  );

  console.log('Administrador criado.');
}

main()
  .catch(error => {
    console.error('Não foi possível criar o administrador:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
