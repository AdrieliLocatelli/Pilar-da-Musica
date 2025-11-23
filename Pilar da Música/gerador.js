const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
require('dotenv').config();

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${GEMINI_API_KEY}`;

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(data));
}

function serveStatic(req, res, parsedUrl) {
  const publicDir = path.join(__dirname, 'public');
  let pathname = parsedUrl.pathname;

  if (pathname === '/') {
    pathname = '/index.html';
  }

  const safePath = pathname.replace(/^\/+/, '');
  const filePath = path.join(publicDir, safePath);

  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Acesso negado');
  }

  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
  };

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Arquivo não encontrado');
    }

    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'text/plain; charset=utf-8' });
    res.end(data);
  });
}

async function callGemini({ instrument, completedTopics, question }) {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY não configurada no arquivo .env');
  }

  const topicsText = Array.isArray(completedTopics) && completedTopics.length
    ? completedTopics.join(', ')
    : 'ainda não informou tópicos concluídos';

  const userQuestion = question && typeof question === 'string' && question.trim()
    ? question.trim()
    : 'Quais próximos passos de estudo você recomenda?';

  const prompt = [
    `Você é um professor de música especializado em ${instrument || 'instrumentos musicais'}.`,
    `O aluno já estudou (ou marcou como visto) os tópicos: ${topicsText}.`,
    'Com base nisso, sugira próximos passos de estudo objetivos e também até 5 recomendações de vídeos ou conteúdos na internet (de preferência YouTube) com título e link.',
    'Explique em português de forma simples e organizada.',
    `Pergunta adicional do aluno: ${userQuestion}.`,
  ].join('\n');

  const payload = {
    contents: [
      {
        parts: [
          { text: prompt },
        ],
      },
    ],
  };

  const response = await fetch(GEMINI_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Erro na Gemini API: ${response.status} - ${text}`);
  }

  const result = await response.json();
  const text = result.candidates &&
    result.candidates[0] &&
    result.candidates[0].content &&
    result.candidates[0].content.parts &&
    result.candidates[0].content.parts[0] &&
    result.candidates[0].content.parts[0].text;

  if (!text) {
    throw new Error('Resposta vazia da Gemini API.');
  }

  return text;
}



async function generateNewTopics(instrument, existingTopics, count = 5) {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY não configurada no arquivo .env');
  }

  const existingTitles = existingTopics.map(t => t.title).join(', ');
  
  // Tentar até 2 vezes com prompts diferentes
  for (let attempt = 1; attempt <= 2; attempt++) {
    const prompt = attempt === 1 
      ? `Gere exatamente ${count} novos tópicos de estudo para ${instrument}, mantendo o mesmo nível de progressão dos existentes.

  Tópicos já existentes (NÃO REPITA NENHUM DELES):
  ${existingTitles}
  
  Retorne APENAS um array JSON puro, SEM formatação Markdown, SEM crases, SEM blocos de código.
  O formato deve ser estritamente:
  [{"id": "string_unica", "title": "Titulo", "meta": "Descricao", "extra": "Dica"}, ...]
  
  Gere IDs únicos sequenciais baseados nos existentes (ex: se o último for g10, gere g11, g12...).`
      : `Retorne apenas um array JSON com ${count} objetos. Cada objeto deve ter: id, title, meta, extra. Instrumento: ${instrument}. Não repita: ${existingTitles}. Sem texto extra, apenas o JSON.`;

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: attempt === 1 ? 0.7 : 0.3,
          maxOutputTokens: 8000,
        },
      }),
    });

    const data = await response.json();
    console.log('Resposta completa da Gemini API:', JSON.stringify(data, null, 2));
    
    if (!response.ok) {
      throw new Error(data.error?.message || 'Erro na API Gemini');
    }

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) {
      throw new Error('Resposta vazia da Gemini');
    }

    // Função robusta para extrair JSON de uma resposta de LLM
    function extractJsonFromResponse(text) {
      // Remover blocos de código markdown e limpar
      let cleanText = text
        .replace(/```json\s*/gi, '')
        .replace(/```\s*$/gi, '')
        .trim();
      
      // Tentar encontrar um array JSON na resposta
      const arrayMatch = cleanText.match(/\[[\s\S]*\]/);
      if (arrayMatch) {
        return arrayMatch[0];
      }
      
      // Se não encontrar array, tentar parse direto
      try {
        const parsed = JSON.parse(cleanText);
        if (Array.isArray(parsed)) {
          return cleanText;
        }
      } catch (e) {
        // Ignorar erro e continuar
      }
      
      // Última tentativa: procurar por objetos JSON individuais e juntar
      const objectMatches = cleanText.match(/\{[^{}]*\}/g);
      if (objectMatches && objectMatches.length > 0) {
        try {
          const objects = objectMatches.map(obj => JSON.parse(obj));
          return JSON.stringify(objects);
        } catch (e) {
          // Ignorar erro
        }
      }
      
      return null;
    }

    // Tentar extrair JSON do texto
    let jsonString = extractJsonFromResponse(text);
    
    if (jsonString) {
      try {
        const topics = JSON.parse(jsonString);
        if (Array.isArray(topics) && topics.length > 0) {
          // Escrever novos tópicos diretamente no JSON
          const fileData = fs.readFileSync(path.join(__dirname, 'baseDeConhecimento.json'), 'utf8');
          const tracks = JSON.parse(fileData);
          
          if (!tracks[instrument]) {
            tracks[instrument] = [];
          }
          
          tracks[instrument].push(...topics);
          
          fs.writeFileSync(path.join(__dirname, 'baseDeConhecimento.json'), JSON.stringify(tracks, null, 2));
          console.log(`${topics.length} novos tópicos adicionados ao ${instrument} no baseDeConhecimento.json`);
          
          return topics;
        }
      } catch (e) {
        console.warn(`Tentativa ${attempt} falhou no parse:`, e.message);
      }
    }
    
    // Se for a primeira tentativa, tentar novamente com prompt mais simples
    if (attempt === 1) {
      console.warn('Primeira tentativa falhou, tentando com prompt mais simples...');
    }
  }

  throw new Error('Não foi possível gerar tópicos válidos após múltiplas tentativas');
}

function handleGeminiRequest(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  if (req.method !== 'POST') {
    res.writeHead(405, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Allow': 'POST, OPTIONS',
    });
    return res.end('Método não permitido');
  }

  let body = '';

  req.on('data', (chunk) => {
    body += chunk;
    if (body.length > 1e6) {
      req.destroy();
    }
  });

  req.on('end', async () => {
    try {
      const data = body ? JSON.parse(body) : {};
      const answer = await callGemini({
        instrument: data.instrument,
        completedTopics: data.completedTopics,
        question: data.question,
      });

      sendJson(res, 200, { answer });
    } catch (err) {
      console.error('Erro ao processar /api/gemini:', err.message);
      sendJson(res, 500, { error: err.message || 'Erro interno no servidor' });
    }
  });
}

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);

  if (parsedUrl.pathname === '/api/gemini') {
    return handleGeminiRequest(req, res);
  }

  if (parsedUrl.pathname === '/api/generate-topics') {
    return handleGenerateTopicsRequest(req, res);
  }

  if (parsedUrl.pathname.startsWith('/api/tracks')) {
    const instrument = parsedUrl.pathname.split('/')[3];
    return handleTracksRequest(req, res, instrument);
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    return serveStatic(req, res, parsedUrl);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Rota não encontrada');
});

function handleGenerateTopicsRequest(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  if (req.method !== 'POST') {
    res.writeHead(405, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Allow': 'POST, OPTIONS',
    });
    return res.end('Método não permitido');
  }

  let body = '';

  req.on('data', (chunk) => {
    body += chunk;
    if (body.length > 1e6) {
      req.destroy();
    }
  });

  req.on('end', async () => {
    try {
      const data = body ? JSON.parse(body) : {};
      const newTopics = await generateNewTopics(data.instrument, data.existingTopics, data.count || 5);

      sendJson(res, 200, { topics: newTopics });
    } catch (err) {
      console.error('Erro ao processar /api/generate-topics:', err.message);
      sendJson(res, 500, { error: err.message || 'Erro interno no servidor' });
    }
  });
}

function handleTracksRequest(req, res, instrument) {
  try {
    const data = fs.readFileSync(path.join(__dirname, 'baseDeConhecimento.json'), 'utf8');
    const tracks = JSON.parse(data);
    
    if (instrument && tracks[instrument]) {
      sendJson(res, 200, { tracks: tracks[instrument] });
    } else if (instrument) {
      sendJson(res, 404, { error: 'Instrumento não encontrado' });
    } else {
      sendJson(res, 200, tracks);
    }
  } catch (err) {
    console.error('Erro ao ler baseDeConhecimento.json:', err.message);
    sendJson(res, 500, { error: 'Erro ao carregar trilhas' });
  }
}

server.listen(PORT, async () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
