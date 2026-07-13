const DEFAULT_TIMEOUT_MS = 10_000;

export async function fetchHtml(url: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<string> {
  const request = async (requestUrl: string, accept: string) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(requestUrl, {
        signal: controller.signal,
        headers: {
          accept,
          "accept-language": "en-HK,en;q=0.9,zh-HK;q=0.8,zh;q=0.7",
          "user-agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121 Safari/537.36"
        },
        next: { revalidate: 60 * 60 * 24 }
      });
    } finally {
      clearTimeout(timeout);
    }
  };

  const response = await request(url, "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");
  if (response.ok) {
    return response.text();
  }

  if (response.status === 403) {
    const sourceUrl = new URL(url);
    const readerTarget = `http://${sourceUrl.host}${sourceUrl.pathname}${sourceUrl.search}`;
    const readerUrl = `https://r.jina.ai/${readerTarget}${sourceUrl.search ? "&" : "?"}_reader=1`;
    const readerResponse = await request(readerUrl, "text/plain,text/markdown;q=0.9,*/*;q=0.8");
    if (readerResponse.ok) {
      return readerResponse.text();
    }
    throw new Error(`HTTP 403 from ${url}; reader fallback returned HTTP ${readerResponse.status}`);
  }

  throw new Error(`HTTP ${response.status} from ${url}`);
}
