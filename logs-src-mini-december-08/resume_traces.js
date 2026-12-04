/*
node resume_traces.js 15-express-mongoose-trace.jsonl /15-express-mongoose.mjs  _filtered-15-express-mongoose-trace.json

*/



/*
** Resume traces de um arquivo JSONL, mantendo apenas o primeiro frame
** da call stack cujo caminho contém o arquivo-alvo.
**
** Quando existem múltiplos traces com a mesma linha e coluna,
** mantém apenas aqueles empatados na menor profundidade da stack.
*/

const fs = require('fs');
const readline = require('readline');
const path = require('path');

// 1. Validação dos argumentos do console
const [,, inputFile, targetFileArg, outputFile] = process.argv;

if (!inputFile || !targetFileArg || !outputFile) {
  console.error('\x1b[31mErro: Argumentos insuficientes.\x1b[0m');
  console.log(
    'Uso: node resume_traces_v2.js <arquivo_input.jsonl> <TARGET_FILE> <arquivo_output.json>'
  );
  process.exit(1);
}

/**
 * Encontra o primeiro frame cujo caminho contém o arquivo-alvo
 * e retorna sua informação e profundidade na stack.
 */
function getTargetFrameInfo(stack, targetFilePath) {
  if (!Array.isArray(stack)) return null;

  const targetFrameIndex = stack.findIndex(frame => {
    if (!frame || !frame.file) return false;

    return frame.file.includes(targetFilePath);
  });

  if (targetFrameIndex === -1) return null;

  return {
    frame: stack[targetFrameIndex],
    depth: targetFrameIndex
  };
}

async function processTraceFile() {
  const inputPath = path.resolve(inputFile);

  if (!fs.existsSync(inputPath)) {
    console.error(
      `\x1b[31mErro: O arquivo de entrada "${inputPath}" não foi encontrado.\x1b[0m`
    );
    process.exit(1);
  }

  const fileStream = fs.createReadStream(inputPath);

  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  const rawTraces = [];
  let totalLines = 0;

  // 2. Leitura e extração dos registros válidos
  for await (const line of rl) {
    totalLines++;

    if (!line.trim()) continue;

    try {
      const trace = JSON.parse(line);

      const frameInfo = getTargetFrameInfo(
        trace.stack,
        targetFileArg
      );

      if (!frameInfo) continue;

      const { frame, depth } = frameInfo;

      const createdAt = trace.createdAt ?? null;
      const settledAt = trace.settledAt ?? null;

      const interval =
        createdAt !== null && settledAt !== null
          ? settledAt - createdAt
          : null;

      // 3. Extração dos campos na ordem desejada
      rawTraces.push({
        functionName: frame.functionName ?? null,
        file: frame.file ?? null,
        line: frame.line ?? null,
        column: frame.column ?? null,
        type: trace.type ?? null,
        origin: trace.origin ?? null,
        asyncId: trace.asyncId ?? null,
        triggerAsyncId: trace.triggerAsyncId ?? null,
        stackDepth: depth,
        createdAt,
        settledAt,
        interval
      });

    } catch (err) {
      console.warn(
        `\x1b[33mAviso: Falha ao analisar o JSON na linha ${totalLines}: ${err.message}\x1b[0m`
      );
    }
  }

  // 4. Identifica a menor profundidade para cada linha e coluna
  const minDepthPerCallSite = new Map();

  for (const trace of rawTraces) {
    const key = `${trace.line}:${trace.column}`;

    const currentMin = minDepthPerCallSite.get(key);

    if (
      currentMin === undefined ||
      trace.stackDepth < currentMin
    ) {
      minDepthPerCallSite.set(key, trace.stackDepth);
    }
  }

  // 5. Mantém os traces com a menor profundidade
  const processedTraces = rawTraces.filter(trace => {
    const key = `${trace.line}:${trace.column}`;

    return trace.stackDepth === minDepthPerCallSite.get(key);
  });

  // 6. Geração do arquivo de saída
  const outputPath = path.resolve(outputFile);

  fs.writeFileSync(
    outputPath,
    JSON.stringify(processedTraces, null, 2),
    'utf-8'
  );

  // 7. Relatório do processamento
  console.log('\n\x1b[32m✔ Processamento concluído!\x1b[0m');
  console.log(`- Linhas lidas:          ${totalLines}`);
  console.log(`- Registros extraídos:   ${rawTraces.length}`); // linhas que contain o target file
  console.log(`- Registros mantidos:    ${processedTraces.length}`); // linhas com o target file e menor stackDepth
  console.log(`- Registros descartados: ${rawTraces.length - processedTraces.length}`); // linhas com o target file mas stackDepth maior que as outras
  console.log(`- Output gerado:         ${outputPath}\n`);
}

processTraceFile().catch(err => {
  console.error(
    '\x1b[31mErro fatal durante o processamento:\x1b[0m',
    err
  );
  process.exit(1);
});
