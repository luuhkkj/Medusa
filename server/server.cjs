const {
  randomBytes,
  scryptSync,
  timingSafeEqual,
} = require('node:crypto');
const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const sharp = require('sharp');
const {
  pool,
  assertDatabaseConfiguration,
  ensureAccountVerificationSchema,
  getMaxAllowedPacketBytes,
} = require('./database.cjs');

const usuarios = [];
const snapshotsUsuarios = new Map();

function mapearUsuario(row) {
  const dadosApp = typeof row.dados_app === 'string'
    ? JSON.parse(row.dados_app)
    : row.dados_app || {};

  return {
    id: row.id,
    nome: row.nome,
    email: row.email ?? '',
    senhaHash: row.senha_hash,
    papel: row.papel,
    statusCadastro: row.status_cadastro,
    criadoEm: row.criado_em,
    contatos: dadosApp.contatos || [],
    viagens: dadosApp.viagens || [],
    dispositivo: dadosApp.dispositivo || null,
    alertasPanico: dadosApp.alertasPanico || [],
  };
}

function snapshotUsuario(usuario) {
  return JSON.stringify(usuario);
}

async function rollbackAfterError(connection) {
  try {
    if (!connection.connection?._closing) {
      await connection.rollback();
    }
  } catch (error) {
    console.error(
      'Falha ao reverter transação MySQL:',
      error.code || error.message,
    );
  }
}

async function inicializarUsuarios() {
  assertDatabaseConfiguration();
  await ensureAccountVerificationSchema();
  const [rows] = await pool.query(
    `SELECT id, nome, email, senha_hash, papel, status_cadastro,
            dados_app, criado_em
     FROM usuario`,
  );

  usuarios.splice(0, usuarios.length, ...rows.map(mapearUsuario));

  for (const usuario of usuarios) {
    snapshotsUsuarios.set(String(usuario.id), snapshotUsuario(usuario));
  }
}

function carregarUsuarios() {
  return usuarios;
}

async function salvarUsuarios(usuariosAlterados) {
  const alterados = usuariosAlterados.filter(usuario => (
    snapshotsUsuarios.get(String(usuario.id)) !== snapshotUsuario(usuario)
  ));

  if (alterados.length === 0) return;

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    for (const usuario of alterados) {
      const dadosApp = {
        contatos: usuario.contatos || [],
        viagens: usuario.viagens || [],
        dispositivo: usuario.dispositivo || null,
        alertasPanico: usuario.alertasPanico || [],
      };

      await connection.execute(
        `UPDATE usuario
         SET nome = ?, email = ?, senha_hash = ?, papel = ?,
             status_cadastro = ?, dados_app = ?
         WHERE id = ?`,
        [
          usuario.nome,
          usuario.email,
          usuario.senhaHash,
          usuario.papel || 'usuario',
          usuario.statusCadastro || 'pendente',
          JSON.stringify(dadosApp),
          usuario.id,
        ],
      );
    }

    await connection.commit();

    for (const usuario of alterados) {
      snapshotsUsuarios.set(String(usuario.id), snapshotUsuario(usuario));
    }
  } catch (error) {
    await rollbackAfterError(connection);
    throw error;
  } finally {
    connection.release();
  }
}

function usuarioPublico(usuario) {
  const { senhaHash, ...dadosPublicos } = usuario;
  return dadosPublicos;
}

function mapearRotaSalva(row) {
  return {
    id: String(row.id),
    titulo: row.rotulo,
    endereco: row.descricao || '',
    criadoEm: row.criado_em,
  };
}

function hashSenha(senha) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(senha, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verificarSenha(senha, hashArmazenado) {
  if (typeof senha !== 'string' || typeof hashArmazenado !== 'string') {
    return false;
  }
  const partesHash = hashArmazenado.split(':');
  if (partesHash.length !== 2) {
    return false;
  }
  const [salt, chaveOriginal] = partesHash;
  const hashBuffer = Buffer.from(chaveOriginal, 'hex');
  const testeBuffer = scryptSync(senha, salt, hashBuffer.length);
  if (hashBuffer.length !== testeBuffer.length) {
    return false;
  }
  return timingSafeEqual(hashBuffer, testeBuffer);
}

async function reduzirImagemParaPacoteMySql(imagem, limiteBytes) {
  if (imagem.length <= limiteBytes) {
    return imagem;
  }

  const perfis = [
    { largura: 1600, qualidade: 78 },
    { largura: 1400, qualidade: 70 },
    { largura: 1200, qualidade: 62 },
    { largura: 1000, qualidade: 55 },
    { largura: 800, qualidade: 45 },
    { largura: 640, qualidade: 35 },
    { largura: 480, qualidade: 30 },
    { largura: 400, qualidade: 25 },
    { largura: 320, qualidade: 20 },
  ];

  for (const perfil of perfis) {
    const reduzida = await sharp(imagem)
      .rotate()
      .resize({
        width: perfil.largura,
        height: perfil.largura,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({
        quality: perfil.qualidade,
        mozjpeg: true,
      })
      .toBuffer();

    if (reduzida.length <= limiteBytes) {
      return reduzida;
    }
  }

  const erro = new Error(
    'Não foi possível reduzir a imagem para o limite permitido pelo MySQL.',
  );

  erro.code = 'IMAGE_EXCEEDS_DB_PACKET_LIMIT';

  throw erro;
}

const app = express();
const sessoes = new Map();

const databaseReady = inicializarUsuarios();
databaseReady.catch(error => {
  console.error('Não foi possível conectar ou inicializar o MySQL:', error.message);
});

app.disable('x-powered-by');
app.use(helmet());

app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');

  const origin = req.get('origin');
  const origensConfiguradas = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean);
  const origemLocalExpo = origin
    && process.env.NODE_ENV !== 'production'
    && /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/.test(origin);

  if (origin && !origensConfiguradas.includes(origin) && !origemLocalExpo) {
    return res.status(403).json({ erro: 'Origem não autorizada.' });
  }

  if (origin && (origensConfiguradas.includes(origin) || origemLocalExpo)) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
  }

  next();
});

app.use((req, res, next) => {
  databaseReady.then(
    () => next(),
    () => res.status(503).json({ erro: 'Banco de dados indisponível.' }),
  );
});

app.use(
  rateLimit({
    windowMs: 60_000,
    limit: 60,
    message: {
      erro: 'Muitas solicitações. Aguarde um minuto.',
    },
  }),
);

setInterval(() => {
  for (const [token, sessao] of sessoes) {
    if (sessao.expiraEm <= Date.now()) {
      sessoes.delete(token);
    }
  }
}, 30_000).unref();

// Rotas de autenticação de usuários
app.post(
  '/v1/auth/cadastro',
  express.json({ limit: '10kb' }),
  async (req, res) => {
    const { nome, email, senha } = req.body || {};

    if (
      !nome ||
      !email ||
      !senha ||
      typeof nome !== 'string' ||
      typeof email !== 'string' ||
      typeof senha !== 'string' ||
      !nome.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        erro: 'Preencha todos os campos obrigatórios (nome, email e senha).',
      });
    }

    if (senha.length < 12 || senha.length > 128) {
      return res.status(400).json({
        erro: 'A senha deve conter entre 12 e 128 caracteres.',
      });
    }

    const emailNormalizado = email.trim().toLowerCase();
    const [usuariosExistentes] = await pool.execute(
      'SELECT id FROM usuario WHERE email = ? LIMIT 1',
      [emailNormalizado],
    );
    if (usuariosExistentes.length > 0) {
      return res.status(409).json({
        erro: 'Este e-mail já está cadastrado.',
      });
    }

    const senhaHash = hashSenha(senha);
    const token = randomBytes(32).toString('base64url');
    const novoUsuario = {
      id: `cadastro-${randomBytes(16).toString('hex')}`,
      nome: nome.trim(),
      email: emailNormalizado,
      senhaHash,
      papel: 'usuario',
      statusCadastro: 'pendente',
      contatos: [],
      viagens: [],
      dispositivo: null,
      alertasPanico: [],
      criadoEm: new Date().toISOString(),
    };
    sessoes.set(token, {
      expiraEm: Date.now() + 24 * 60 * 60_000,
      cadastroPendente: novoUsuario,
    });

    return res.status(201).json({
      mensagem: 'Cadastro iniciado. Envie o perfil para análise.',
      token,
      usuario: usuarioPublico(novoUsuario),
    });
  },
);

app.post(
  '/v1/auth/login',
  express.json({ limit: '10kb' }),
  (req, res) => {
    const { email, senha } = req.body || {};

    if (
      !email ||
      !senha ||
      typeof email !== 'string' ||
      typeof senha !== 'string' ||
      !email.trim()
    ) {
      return res.status(400).json({
        erro: 'Informe o e-mail e a senha.',
      });
    }

    const emailNormalizado = email.trim().toLowerCase();
    const usuarios = carregarUsuarios();

    const usuario = usuarios.find(
      u => (u.email || '').toLowerCase() === emailNormalizado,
    );

    if (!usuario || !verificarSenha(senha, usuario.senhaHash)) {
      return res.status(401).json({
        erro: 'E-mail ou senha incorretos.',
      });
    }

    if (
      usuario.papel !== 'admin'
      && usuario.statusCadastro !== 'aprovado'
    ) {
      const mensagem = usuario.statusCadastro === 'rejeitado'
        ? 'O cadastro não foi aprovado. Entre em contato com o suporte.'
        : 'Seu cadastro ainda aguarda aprovação do administrador.';

      return res.status(403).json({
        erro: mensagem,
        statusCadastro: usuario.statusCadastro,
      });
    }

    const token = randomBytes(32).toString('base64url');

    sessoes.set(token, {
      usuarioId: usuario.id,
      expiraEm: Date.now() + 24 * 60 * 60_000,
    });

    return res.status(200).json({
      mensagem: 'Login realizado com sucesso!',
      token,
      usuario: usuarioPublico(usuario),
    });
  },
);

function autenticarSessao(req, res, next) {
  const authHeader = req.get('authorization');
  const token = authHeader?.match(/^Bearer\s+([A-Za-z0-9_-]+)$/i)?.[1];

  if (!token) {
    return res.status(401).json({
      erro: 'Token de autenticação não fornecido ou inválido.',
    });
  }

  const sessao = sessoes.get(token);

  if (
    !sessao
    || sessao.expiraEm <= Date.now()
    || (!sessao.usuarioId && !sessao.cadastroPendente)
  ) {
    return res.status(401).json({
      erro: 'Sessão expirada ou não autorizada. Faça login novamente.',
    });
  }

  const usuario = sessao.cadastroPendente
    || carregarUsuarios().find(u => u.id === sessao.usuarioId);

  if (!usuario) {
    return res.status(404).json({
      erro: 'Usuário não encontrado.',
    });
  }

  req.usuarioLogado = usuario;
  req.usuarioId = sessao.usuarioId ?? null;
  req.sessao = sessao;
  req.token = token;
  next();
}

function autenticarUsuario(req, res, next) {
  return autenticarSessao(req, res, () => {
    if (
      req.usuarioLogado.papel !== 'admin'
      && req.usuarioLogado.statusCadastro !== 'aprovado'
    ) {
      return res.status(403).json({
        erro: 'O cadastro ainda não foi aprovado.',
      });
    }

    next();
  });
}

function autenticarAdministrador(req, res, next) {
  return autenticarUsuario(req, res, () => {
    if (req.usuarioLogado.papel !== 'admin') {
      return res.status(403).json({ erro: 'Acesso restrito ao administrador.' });
    }

    next();
  });
}


app.post(
  '/v1/verificacoes',
  autenticarSessao,
  express.json({ limit: '11mb' }),
  async (req, res) => {
    const usuario = req.usuarioLogado;

    const {
      rosto,
      documentoFrente,
      documentoVerso,
      consentimento,
    } = req.body || {};

    if (
      usuario.papel !== 'usuario'
      || usuario.statusCadastro !== 'pendente'
    ) {
      return res.status(409).json({
        erro: 'Este perfil não pode ser enviado para análise.',
      });
    }

    if (consentimento !== true) {
      return res.status(400).json({
        erro: 'É necessário autorizar o uso das fotos para a verificação.',
      });
    }

    const fotos = [rosto, documentoFrente, documentoVerso];

    if (fotos.some(foto => typeof foto !== 'string')) {
      return res.status(400).json({
        erro: 'Envie a foto do rosto e as fotos da frente e do verso do documento.',
      });
    }

    const imagens = fotos.map(foto => {
      if (
        !/^[A-Za-z0-9+/]+={0,2}$/.test(foto)
        || foto.length > 3_500_000
      ) {
        return null;
      }

      const imagem = Buffer.from(foto, 'base64');

      const base64Original = foto.replace(/=+$/, '');
      const base64Decodificado = imagem.toString('base64').replace(/=+$/, '');

      if (
        imagem.length < 512
        || imagem.length > 2_500_000
        || base64Original !== base64Decodificado
        || imagem[0] !== 0xff
        || imagem[1] !== 0xd8
        || imagem[2] !== 0xff
      ) {
        return null;
      }

      return imagem;
    });

    if (imagens.some(imagem => imagem === null)) {
      return res.status(400).json({
        erro: 'Uma ou mais fotos estão inválidas ou excedem o tamanho permitido.',
      });
    }

    const limitePacote = getMaxAllowedPacketBytes();
    const reservaBytes = 64 * 1024;
    const limiteFotoBytes = Math.floor(
      (limitePacote - reservaBytes) * 0.70,
    );

    if (limiteFotoBytes <= 512) {
      return res.status(503).json({
        erro: 'O limite de pacotes configurado no MySQL é insuficiente.',
      });
    }

    const imagensProntas = [];

    try {
      for (const imagem of imagens) {
        imagensProntas.push(
          await reduzirImagemParaPacoteMySql(
            imagem,
            limiteFotoBytes,
          ),
        );
      }
    } catch (error) {
      if (error.code === 'IMAGE_EXCEEDS_DB_PACKET_LIMIT') {
        return res.status(413).json({
          erro: 'Não foi possível reduzir as fotos ao tamanho permitido pelo banco. Tente capturá-las novamente.',
        });
      }

      throw error;
    }

    const connection = await pool.getConnection();
    const cadastroPendente = req.sessao.cadastroPendente;

    let usuarioId = req.usuarioId;
    let solicitacaoId;

    try {
      await connection.beginTransaction();

      if (cadastroPendente) {
        const [emailExistente] = await connection.execute(
          'SELECT id FROM usuario WHERE email = ? LIMIT 1 FOR UPDATE',
          [usuario.email],
        );

        if (emailExistente.length > 0) {
          await connection.rollback();

          return res.status(409).json({
            erro: 'Este e-mail já foi cadastrado antes do envio da verificação.',
          });
        }

        const [resultadoUsuario] = await connection.execute(
          `INSERT INTO usuario
            (nome, email, senha_hash, papel, status_cadastro, dados_app)
           VALUES (?, ?, ?, 'usuario', 'em_analise', JSON_OBJECT())`,
          [usuario.nome, usuario.email, usuario.senhaHash],
        );

        usuarioId = resultadoUsuario.insertId;
      } else {
        await connection.execute(
          'SELECT id FROM usuario WHERE id = ? FOR UPDATE',
          [usuarioId],
        );
      }

      const [solicitacoes] = await connection.execute(
        `SELECT id FROM solicitacoes_aprovacao
         WHERE usuario_id = ? AND status = 'em_analise'
         LIMIT 1`,
        [usuarioId],
      );

      if (solicitacoes.length > 0) {
        await connection.rollback();

        return res.status(409).json({
          erro: 'O perfil já está em análise.',
        });
      }

      const [resultado] = await connection.execute(
        `INSERT INTO solicitacoes_aprovacao
          (usuario_id, status, consentimento_documentos_em)
         VALUES (?, 'em_analise', CURRENT_TIMESTAMP)`,
        [usuarioId],
      );

      solicitacaoId = resultado.insertId;

      // Cria o registro antes de gravar cada imagem em um pacote separado.
      await connection.execute(
        `INSERT INTO documentos_aprovacao
          (solicitacao_id, rosto, documento_frente, documento_verso)
         VALUES (?, ?, ?, ?)`,
        [
          solicitacaoId,
          Buffer.alloc(0),
          Buffer.alloc(0),
          Buffer.alloc(0),
        ],
      );
      await connection.execute(
        'UPDATE documentos_aprovacao SET rosto = ? WHERE solicitacao_id = ?',
        [imagensProntas[0], solicitacaoId],
      );
      await connection.execute(
        'UPDATE documentos_aprovacao SET documento_frente = ? WHERE solicitacao_id = ?',
        [imagensProntas[1], solicitacaoId],
      );
      await connection.execute(
        'UPDATE documentos_aprovacao SET documento_verso = ? WHERE solicitacao_id = ?',
        [imagensProntas[2], solicitacaoId],
      );

      await connection.execute(
        `UPDATE usuario
         SET status_cadastro = 'em_analise'
         WHERE id = ?`,
        [usuarioId],
      );

      await connection.commit();

    } catch (error) {
      await rollbackAfterError(connection);

      if (cadastroPendente && error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          erro: 'Este e-mail já foi cadastrado antes do envio da verificação.',
        });
      }

      throw error;

    } finally {
      connection.release();
    }

    usuario.id = usuarioId;
    usuario.statusCadastro = 'em_analise';

    if (cadastroPendente) {
      usuarios.push(usuario);
      req.sessao.usuarioId = usuarioId;
      delete req.sessao.cadastroPendente;
    }

    snapshotsUsuarios.set(
      String(usuario.id),
      snapshotUsuario(usuario),
    );

    return res.status(201).json({
      solicitacaoId,
      status: 'em_analise',
    });
  },
);


app.get('/v1/admin/solicitacoes', autenticarAdministrador, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT s.id, s.usuario_id, s.solicitada_em,
            u.nome, u.email, u.status_cadastro
     FROM solicitacoes_aprovacao s
     JOIN usuario u ON u.id = s.usuario_id
     WHERE s.status = 'em_analise'
     ORDER BY s.solicitada_em ASC`,
  );

  return res.status(200).json(rows);
});

app.get(
  '/v1/admin/solicitacoes/:id/documentos',
  autenticarAdministrador,
  async (req, res) => {
    const solicitacaoId = Number(req.params.id);
    if (!Number.isSafeInteger(solicitacaoId) || solicitacaoId < 1) {
      return res.status(400).json({ erro: 'Solicitação inválida.' });
    }

    const [rows] = await pool.execute(
      `SELECT d.rosto, d.documento_frente, d.documento_verso
       FROM documentos_aprovacao d
       JOIN solicitacoes_aprovacao s ON s.id = d.solicitacao_id
       WHERE s.id = ? AND s.status = 'em_analise'`,
      [solicitacaoId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        erro: 'As fotos desta solicitação não estão disponíveis.',
      });
    }

    return res.status(200).json({
      rosto: Buffer.from(rows[0].rosto).toString('base64'),
      documentoFrente: Buffer.from(rows[0].documento_frente).toString('base64'),
      documentoVerso: Buffer.from(rows[0].documento_verso).toString('base64'),
    });
  },
);

app.post(
  '/v1/admin/solicitacoes/:id/decisao',
  express.json({ limit: '2kb' }),
  autenticarAdministrador,
  async (req, res) => {
    const solicitacaoId = Number(req.params.id);
    const { decisao, motivo } = req.body || {};

    if (
      !Number.isSafeInteger(solicitacaoId)
      || !['aprovado', 'rejeitado'].includes(decisao)
      || (motivo !== undefined && (typeof motivo !== 'string' || motivo.length > 500))
    ) {
      return res.status(400).json({ erro: 'Decisão ou solicitação inválida.' });
    }

    const connection = await pool.getConnection();
    let usuarioId;

    try {
      await connection.beginTransaction();
      const [solicitacoes] = await connection.execute(
        `SELECT id, usuario_id FROM solicitacoes_aprovacao
         WHERE id = ? AND status = 'em_analise'
         FOR UPDATE`,
        [solicitacaoId],
      );

      if (solicitacoes.length === 0) {
        await connection.rollback();
        return res.status(404).json({ erro: 'Solicitação não encontrada.' });
      }

      usuarioId = solicitacoes[0].usuario_id;

      await connection.execute(
        `UPDATE solicitacoes_aprovacao
         SET status = ?, analisada_em = CURRENT_TIMESTAMP,
             analisada_por = ?, motivo = ?
         WHERE id = ?`,
        [decisao, req.usuarioId, motivo?.trim() || null, solicitacaoId],
      );
      await connection.execute(
        `UPDATE usuario
         SET status_cadastro = ?,
             email = CASE WHEN ? = 'rejeitado' THEN NULL ELSE email END
         WHERE id = ?`,
        [decisao, decisao, usuarioId],
      );
      await connection.execute(
        'DELETE FROM documentos_aprovacao WHERE solicitacao_id = ?',
        [solicitacaoId],
      );
      await connection.execute(
        `INSERT INTO auditoria_aprovacao
          (solicitacao_id, usuario_id, administrador_id, decisao, motivo)
         VALUES (?, ?, ?, ?, ?)`,
        [solicitacaoId, usuarioId, req.usuarioId, decisao, motivo?.trim() || null],
      );

      await connection.commit();
    } catch (error) {
      await rollbackAfterError(connection);
      throw error;
    } finally {
      connection.release();
    }

    const usuario = usuarios.find(item => item.id === usuarioId);
    if (usuario) {
      usuario.statusCadastro = decisao;
      if (decisao === 'rejeitado') {
        usuario.email = '';
      }
      snapshotsUsuarios.set(String(usuario.id), snapshotUsuario(usuario));
    }

    return res.status(200).json({ solicitacaoId, status: decisao });
  },
);

// Endpoint protegido de perfil do usuário autenticado
app.get('/v1/perfil', autenticarUsuario, async (req, res) => {
  const usuario = req.usuarioLogado;
  const contatos = Array.isArray(usuario.contatos) ? usuario.contatos : [];
  const [rotas] = await pool.execute(
    `SELECT id, rotulo, descricao, criado_em
     FROM rotas_salvas
     WHERE usuario_id = ? AND ativa = 1
     ORDER BY criado_em DESC`,
    [usuario.id],
  );
  const rotasSalvas = rotas.map(mapearRotaSalva);

  const dadosPerfil = {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    contatos,
    rotasSalvas,
    rotas: rotasSalvas,
    criadoEm: usuario.criadoEm,
    papel: usuario.papel,
    statusCadastro: usuario.statusCadastro,
  };

  return res.status(200).json({
    ...dadosPerfil,
    usuario: dadosPerfil,
  });
});

// Endpoints de Rotas Salvas do Usuário

// Listar rotas salvas
app.get('/v1/rotas', autenticarUsuario, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT id, rotulo, descricao, criado_em
     FROM rotas_salvas
     WHERE usuario_id = ? AND ativa = 1
     ORDER BY criado_em DESC`,
    [req.usuarioId],
  );
  const rotasSalvas = rows.map(mapearRotaSalva);
  return res.status(200).json(rotasSalvas);
});

// Adicionar nova rota salva
app.post(
  '/v1/rotas',
  express.json({ limit: '10kb' }),
  autenticarUsuario,
  async (req, res) => {
    const { titulo, endereco, tipo, icone } = req.body || {};

    if (
      typeof titulo !== 'string'
      || !titulo.trim()
      || titulo.trim().length > 100
    ) {
      return res.status(400).json({
        erro: 'Informe um título com até 100 caracteres.',
      });
    }

    if (
      typeof endereco !== 'string'
      || !endereco.trim()
      || endereco.trim().length > 255
    ) {
      return res.status(400).json({
        erro: 'Informe um endereço com até 255 caracteres.',
      });
    }

    const tituloNorm = titulo.trim().toLowerCase();
    let iconeResolvido = icone || tipo;
    let tipoResolvido = tipo;

    if (!iconeResolvido) {
      if (
        /\b(trabalho|servico|serviço|trampo|office|work)\b/i.test(tituloNorm)
      ) {
        iconeResolvido = 'briefcase';
        tipoResolvido = tipoResolvido || 'trabalho';
      } else if (
        /\b(casa|home|lar|ap|apto|apartamento|residencia|residência)\b/i.test(tituloNorm)
      ) {
        iconeResolvido = 'home';
        tipoResolvido = tipoResolvido || 'casa';
      } else if (
        /\b(faculdade|universidade|escola|curso|colegio|colégio|estudo)\b/i.test(tituloNorm)
      ) {
        iconeResolvido = 'book';
        tipoResolvido = tipoResolvido || 'estudo';
      } else if (
        /\b(academia|treino|crossfit|gym|fitness)\b/i.test(tituloNorm)
      ) {
        iconeResolvido = 'activity';
        tipoResolvido = tipoResolvido || 'saude';
      } else {
        iconeResolvido = 'map-pin';
        tipoResolvido = tipoResolvido || 'outro';
      }
    }

    const [resultado] = await pool.execute(
      `INSERT INTO rotas_salvas (usuario_id, rotulo, descricao, ativa)
       VALUES (?, ?, ?, 1)`,
      [req.usuarioId, titulo.trim(), endereco.trim()],
    );
    const novaRota = {
      id: String(resultado.insertId),
      titulo: titulo.trim(),
      endereco: endereco.trim(),
      tipo: tipoResolvido || 'outro',
      icone: iconeResolvido,
      criadoEm: new Date().toISOString(),
    };

    return res.status(201).json({
      mensagem: 'Rota salva com sucesso!',
      rota: novaRota,
    });
  },
);

// Remover rota salva
app.delete('/v1/rotas/:id', autenticarUsuario, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(404).json({ erro: 'Rota não encontrada.' });
  }

  const [resultado] = await pool.execute(
    'DELETE FROM rotas_salvas WHERE id = ? AND usuario_id = ?',
    [id, req.usuarioId],
  );
  if (resultado.affectedRows === 0) {
    return res.status(404).json({
      erro: 'Rota não encontrada.',
    });
  }

  return res.status(200).json({
    mensagem: 'Rota removida com sucesso!',
    id: String(id),
  });
});

// Endpoint autenticado: Obter pontos de alerta/risco mapeados
app.get('/v1/mapa/pontos-risco', autenticarUsuario, async (req, res) => {
  const { nivelRisco } = req.query || {};
  const [rows] = await pool.execute(
    `SELECT r.id AS rota_id, r.nome, r.descricao, r.segura,
            r.recomendada, r.perigosa, p.id AS ponto_id, p.posicao,
            p.latitude, p.longitude
     FROM rotas_aprendidas r
     JOIN pontos_rota p
       ON p.rota_id = r.id AND p.tipo_rota = 'aprendida'
     WHERE r.perigosa = 1 OR r.segura = 0
     ORDER BY r.id, p.posicao`,
  );
  const pontos = rows.map(row => ({
    id: String(row.ponto_id),
    titulo: row.nome || `Rota ${row.rota_id}`,
    descricao: row.descricao || 'Ponto de uma rota avaliada como perigosa.',
    nivelRisco: row.perigosa ? 'alto' : 'medio',
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
  }));
  const filtrados = typeof nivelRisco === 'string'
    ? pontos.filter(ponto => ponto.nivelRisco === nivelRisco.toLowerCase())
    : pontos;

  return res.status(200).json(filtrados);
});

// Endpoint autenticado: Iniciar trajeto / viagem
app.post(
  '/v1/viagens/iniciar',
  express.json({ limit: '10kb' }),
  autenticarUsuario,
  async (req, res) => {
    const { destino, origem, rotaId, latitude, longitude, titulo, endereco } =
      req.body || {};

    const destinoFinal = destino || titulo || endereco;

    if (!destinoFinal || typeof destinoFinal !== 'string' || !destinoFinal.trim()) {
      return res.status(400).json({
        erro: 'Informe o destino do trajeto.',
      });
    }

    const novaViagem = {
      id: randomBytes(16).toString('hex'),
      destino: destinoFinal.trim(),
      origem:
        origem && typeof origem === 'string' && origem.trim()
          ? origem.trim()
          : 'Localização atual',
      rotaId: rotaId || null,
      status: 'em_andamento',
      latitude: typeof latitude === 'number' ? latitude : null,
      longitude: typeof longitude === 'number' ? longitude : null,
      iniciadoEm: new Date().toISOString(),
    };

    const usuarios = carregarUsuarios();
    const index = usuarios.findIndex(u => u.id === req.usuarioId);

    if (index === -1) {
      return res.status(404).json({
        erro: 'Usuário não encontrado.',
      });
    }

    if (!Array.isArray(usuarios[index].viagens)) {
      usuarios[index].viagens = [];
    }

    usuarios[index].viagens.push(novaViagem);
    await salvarUsuarios(usuarios);

    return res.status(201).json({
      mensagem: 'Trajeto iniciado com sucesso!',
      viagem: novaViagem,
    });
  },
);

// Endpoints do Chaveiro Inteligente / Dispositivo de Proteção Física

// Obter status do dispositivo pareado
app.get('/v1/dispositivos/status', autenticarUsuario, (req, res) => {
  const usuario = req.usuarioLogado;
  const dispositivo = usuario.dispositivo;

  if (!dispositivo || typeof dispositivo !== 'object') {
    return res.status(200).json({
      dispositivo: null,
      conectado: false,
    });
  }

  return res.status(200).json({
    dispositivo: {
      id: dispositivo.id,
      nome: dispositivo.nome,
      conectado: dispositivo.conectado === true,
      nivelBateria: dispositivo.nivelBateria,
      ultimoPing: dispositivo.ultimoPing,
      versaoFirmware: dispositivo.versaoFirmware,
      codigoIdentificador: dispositivo.codigoIdentificador,
      pareadoEm: dispositivo.pareadoEm,
    },
    conectado: dispositivo.conectado === true,
  });
});

// Parear novo dispositivo inteligente
app.post(
  '/v1/dispositivos/parear',
  express.json({ limit: '10kb' }),
  autenticarUsuario,
  (req, res) => {
    return res.status(503).json({
      erro: 'O pareamento ficará disponível quando a integração do dispositivo estiver pronta.',
    });
  },
);

// Acionar alerta de pânico pelo chaveiro
app.post(
  '/v1/dispositivos/alerta-panico',
  express.json({ limit: '10kb' }),
  autenticarUsuario,
  async (req, res) => {
    const usuarios = carregarUsuarios();
    const index = usuarios.findIndex(u => u.id === req.usuarioId);

    if (index === -1) {
      return res.status(404).json({
        erro: 'Usuário não encontrado.',
      });
    }

    const dispositivo = usuarios[index].dispositivo;

    if (!dispositivo || !dispositivo.conectado) {
      return res.status(400).json({
        erro: 'Nenhum dispositivo conectado para acionamento do botão de pânico.',
      });
    }

    const latitude = req.body?.latitude;
    const longitude = req.body?.longitude;
    if (
      typeof latitude !== 'number'
      || !Number.isFinite(latitude)
      || latitude < -90
      || latitude > 90
      || typeof longitude !== 'number'
      || !Number.isFinite(longitude)
      || longitude < -180
      || longitude > 180
    ) {
      return res.status(400).json({
        erro: 'Informe a localização atual do dispositivo para registrar o alerta.',
      });
    }

    // Atualiza o último ping do dispositivo
    dispositivo.ultimoPing = new Date().toISOString();

    const novoAlerta = {
      id: randomBytes(16).toString('hex'),
      tipo: 'botao_panico_chaveiro',
      dispositivoId: dispositivo.id,
      dispositivoNome: dispositivo.nome,
      dataHora: new Date().toISOString(),
      status: 'acionado',
      localizacao: { latitude, longitude },
    };

    if (!Array.isArray(usuarios[index].alertasPanico)) {
      usuarios[index].alertasPanico = [];
    }

    usuarios[index].alertasPanico.push(novoAlerta);
    await salvarUsuarios(usuarios);

    return res.status(201).json({
      mensagem: 'Alerta de pânico registrado com sucesso!',
      alerta: novoAlerta,
      dispositivo,
    });
  },
);

// Desparear dispositivo
app.post('/v1/dispositivos/desparear', autenticarUsuario, async (req, res) => {
  const usuarios = carregarUsuarios();
  const index = usuarios.findIndex(u => u.id === req.usuarioId);

  if (index === -1) {
    return res.status(404).json({
      erro: 'Usuário não encontrado.',
    });
  }

  usuarios[index].dispositivo = null;
  await salvarUsuarios(usuarios);

  return res.status(200).json({
    mensagem: 'Dispositivo despareado com sucesso!',
    dispositivo: null,
    conectado: false,
  });
});

app.use((erro, req, res, next) => {
  if (res.headersSent) {
    return next(erro);
  }

  const status = erro.type === 'entity.too.large' ? 413
    : erro.type === 'entity.parse.failed' ? 400
      : 500;

  console.error(
    `Erro na API ${req.method} ${req.path} [${erro.code || erro.type || 'sem código'}]:`,
    erro.stack || erro.message,
  );
  return res.status(status).json({
    erro: status === 413
      ? 'A solicitação ultrapassou o limite permitido.'
      : status === 400
        ? 'Solicitação inválida.'
        : 'Não foi possível concluir a solicitação.',
  });
});

const port = Number(process.env.API_PORT || 3333);
const host = process.env.API_HOST || '0.0.0.0';
const servidor = app.listen(port, host, () => {
  console.log(`API disponível em ${host}:${port}`);
});

servidor.requestTimeout = 30_000;
servidor.headersTimeout = 10_000;

module.exports = {
  app,
  servidor,
  sessoes,
  carregarUsuarios,
  salvarUsuarios,
  databaseReady,
};
