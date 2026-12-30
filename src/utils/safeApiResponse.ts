/**
 * Safe JSON response parser for `/api/*` calls.
 * Prevents raw JavaScript syntax errors such as:
 *   `Unexpected token '<', "<!doctype "... is not valid JSON`
 * when a server, proxy, or service worker returns HTML or empty text instead of JSON.
 */

export async function parseJsonResponseSafe<T = Record<string, unknown>>(
  response: Response,
  fallbackErrorMessage = 'O servidor retornou uma resposta inesperada. Tente novamente em instantes.'
): Promise<T> {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const rawText = await response.text();
  const trimmed = rawText.trim();

  if (trimmed.length === 0) {
    if (!response.ok) {
      throw new Error(getFriendlyHttpError(response.status, fallbackErrorMessage));
    }
    return {} as T;
  }

  const looksLikeHtml =
    contentType.includes('text/html') ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<!DOCTYPE') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<HTML');

  if (looksLikeHtml) {
    throw new Error(getFriendlyHtmlFallbackMessage(response.status));
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    if (!response.ok) {
      throw new Error(getFriendlyHttpError(response.status, fallbackErrorMessage));
    }
    throw new Error(fallbackErrorMessage);
  }
}

function getFriendlyHttpError(status: number, fallback: string): string {
  if (status === 413) {
    return 'O arquivo ou conteúdo enviado excede o tamanho máximo permitido (25 MB). Reduza o tamanho do arquivo ou envie em partes menores.';
  }
  if (status === 401 || status === 403) {
    return 'Sua sessão expirou ou não possui permissão para esta operação. Faça login novamente.';
  }
  if (status === 404) {
    return 'Serviço do servidor não encontrado no momento. Atualize a página e tente novamente.';
  }
  if (status === 429) {
    return 'Muitas solicitações seguidas. Aguarde alguns segundos e tente novamente.';
  }
  if (status === 500) {
    return 'O servidor encontrou um erro interno ao processar a solicitação (HTTP 500). Tente novamente em instantes.';
  }
  if (status === 502 || status === 503 || status === 504) {
    return 'O servidor está temporariamente indisponível ou demorou a responder. Aguarde alguns instantes e tente novamente.';
  }
  return fallback;
}

function getFriendlyHtmlFallbackMessage(status: number): string {
  if (status === 413) {
    return 'O arquivo enviado é grande demais para processamento online (limite de 25 MB). Tente reduzir o arquivo ou dividi-lo em partes.';
  }
  if (status === 502 || status === 503 || status === 504) {
    return 'O servidor online está reiniciando ou temporariamente ocupado. Aguarde alguns segundos e tente novamente.';
  }
  return 'O serviço online do servidor não respondeu em formato JSON (possível oscilação de conexão ou servidor indisponível). Recarregue a página ou utilize o modo offline local.';
}
