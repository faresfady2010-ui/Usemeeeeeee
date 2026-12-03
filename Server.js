const http = require('http');
const fs = require('fs');
const path = require('path');
const { findBusinessKnowledge } = require('./business-knowledge');
const { buildKnowledgeContext } = require('./knowledge-format');

const PORT = process.env.PORT || 5000;
const mimeTypes = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript',
    '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'
};

function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        req.on('data', chunk => chunks.push(chunk));
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });
}

const TRUSTED_SOURCE_HOSTS = [
    'worldbank.org', 'oecd.org', 'imf.org', 'sba.gov', 'hbs.edu', 'investopedia.com',
    'bls.gov', 'bea.gov', 'census.gov', 'ons.gov.uk', 'ec.europa.eu', 'federalreserve.gov'
];
function isTrustedSourceUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && TRUSTED_SOURCE_HOSTS.some(host => url.hostname === host || url.hostname.endsWith(`.${host}`));
    } catch { return false; }
}
function stripHtml(value) {
    return String(value || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}
function relevantText(query, text) {
    const words = String(query || '').toLowerCase().match(/[a-z]{4,}/g) || [];
    const content = String(text || '').toLowerCase();
    const meaningful = [...new Set(words)].filter(word => !['what', 'when', 'where', 'which', 'should', 'would', 'could', 'about', 'business', 'explain', 'calculate', 'compare'].includes(word));
    return meaningful.length > 0 && meaningful.some(word => content.includes(word));
}

// DuckDuckGo Instant Answer is treated only as a discovery mechanism. A source is
// attached only if it is from an allow-listed publisher and its original HTTPS page
// responds successfully. No search result means no citation.
async function discoverVerifiedSource(query) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
        const searchUrl = new URL('https://api.duckduckgo.com/');
        searchUrl.searchParams.set('q', query.slice(0, 180));
        searchUrl.searchParams.set('format', 'json');
        searchUrl.searchParams.set('no_html', '1');
        searchUrl.searchParams.set('no_redirect', '1');
        const searchResponse = await fetch(searchUrl, { signal: controller.signal, headers: { 'User-Agent': 'UsemeeBusinessAssistant/1.0' } });
        if (!searchResponse.ok) return null;
        const result = await searchResponse.json();
        const candidateUrl = result.AbstractURL;
        const extract = stripHtml(result.AbstractText);
        const heading = stripHtml(result.Heading);
        if (!candidateUrl || !extract || !isTrustedSourceUrl(candidateUrl) || !relevantText(query, `${heading} ${extract}`)) return null;
        const pageResponse = await fetch(candidateUrl, { signal: controller.signal, redirect: 'follow', headers: { 'User-Agent': 'UsemeeBusinessAssistant/1.0' } });
        if (!pageResponse.ok || !isTrustedSourceUrl(pageResponse.url)) return null;
        const html = await pageResponse.text();
        const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const title = stripHtml(titleMatch?.[1]) || heading;
        if (!title || !relevantText(query, `${title} ${extract}`)) return null;
        return [{ title, publisher: new URL(pageResponse.url).hostname.replace(/^www\./, ''), url: pageResponse.url, description: extract, verified: true }];
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

function sourcesInAnswer(answer, sources) {
    return sources.filter((_, index) => new RegExp(`\\[Source ${index + 1}\\]`, 'i').test(answer));
}

const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

    if (req.method === 'POST' && (req.url === '/api/chat' || req.url === '/api/translate')) {
        try {
            const incoming = JSON.parse(await readBody(req));
            let messages;
            let maxTokens = 1600;
            let sources = [];
            if (req.url === '/api/chat') {
                const message = typeof incoming.message === 'string' ? incoming.message.trim() : '';
                if (!message || message.length > 4000) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Provide a message no longer than 4000 characters.' }));
                    return;
                }
                const history = Array.isArray(incoming.history) ? incoming.history
                    .filter(item => ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
                    .slice(-10).map(item => ({ role: item.role, content: item.content.slice(0, 4000) })) : [];
                const knowledge = findBusinessKnowledge(message);
                sources = await discoverVerifiedSource(message) || [];
                const researchContext = sources.length
                    ? `\n\nLIVE SOURCE RETRIEVAL (only use if it directly supports your answer):\n[Source 1] ${sources[0].title} — ${sources[0].publisher}\nURL: ${sources[0].url}\nRetrieved extract: ${sources[0].description}\nCite the source inline using exactly [Source 1] only beside a claim directly supported by this extract. Do not add any other citation or imply broader support.`
                    : '\n\nNo verified external source was retrieved for this question. Do not invent, guess, or claim to have consulted a source, URL, statistic, or quotation. If current or jurisdiction-specific facts are needed, say that they need checking against an official source.';
                const knowledgeContext = buildKnowledgeContext(knowledge);
                messages = [
                    { role: 'system', content: `You are Usemee, a practical business advisor for founders and small businesses. Answer all parts of the user's question, including follow-ups using the supplied conversation history. When relevant internal business knowledge is supplied, format the answer consistently: start with a short **Answer**; add **How it works** or **Key points**; add **Formula** for a calculation topic and show variable meanings; then add **Practical application**. Include a compact Markdown table when the user asks for a comparison or when comparing two or more options materially improves the answer. Give a worked example only with inputs supplied by the user or label all invented inputs explicitly as hypothetical; never present hypothetical values as real business data. Explain what calculated results mean and state assumptions, units, and time period. Break multi-part questions into numbered sections. Give practical recommendations with reasoning and identify missing information instead of making assumptions. The internal note and formulas are learning aids, not external sources. Do not invent statistics, quotations, laws, or guarantees. Legal, tax, and investment rules vary by location; ask or caveat the jurisdiction and recommend a qualified professional when appropriate. Cite only the retrieved extract using its exact [Source N] marker and only for a claim it directly supports. Do not invent references. When none was retrieved, do not provide citations and tell the user if source verification is important.${knowledgeContext}${researchContext}` },
                    ...history,
                    { role: 'user', content: message }
                ];
            } else {
                const languageNames = { es: 'Spanish', fr: 'French', de: 'German', ar: 'Arabic' };
                const text = typeof incoming.text === 'string' ? incoming.text : '';
                const language = languageNames[incoming.targetLang];
                if (!text || !language) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Provide text and a supported target language.' }));
                    return;
                }
                messages = [{ role: 'user', content: `Translate this text into ${language}. Preserve its tone and formatting. Return only the translation.\n\n${text.slice(0, 12000)}` }];
                maxTokens = 2000;
            }
            const apiKey = process.env.GROQ_API_KEY;
            if (!apiKey) {
                res.writeHead(503, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'AI service is not configured. Set GROQ_API_KEY on the server.' }));
                return;
            }
            const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
                body: JSON.stringify({ model: 'meta-llama/llama-4-scout-17b-16e-instruct', messages, max_tokens: maxTokens })
            });
            const groqData = await groqRes.json();
            if (!groqRes.ok) {
                res.writeHead(groqRes.status, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: groqData.error?.message || 'AI request failed.' }));
                return;
            }
            const answer = groqData.choices?.[0]?.message?.content?.trim() || '';
            const usedSources = req.url === '/api/chat' ? sourcesInAnswer(answer, sources) : [];
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ response: answer, sources: usedSources, sourceNote: usedSources.length ? '' : 'No external sources were verified and used for this answer.' }));
        } catch (e) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: e.message }));
        }
        return;
    }

    if (req.method === 'POST' && req.url === '/api/analyze') {
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) { res.writeHead(500, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'Groq API key not configured on server.' })); return; }
        try {
            const incoming = JSON.parse(await readBody(req));
            const parts = incoming.contents?.[0]?.parts || [];
            const textPart = parts.find(part => part.text);
            const imagePart = parts.find(part => part.inline_data);
            if (!imagePart) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'This endpoint only accepts image requests.' })); return; }
            const messages = [{ role: 'user', content: [
                { type: 'image_url', image_url: { url: `data:${imagePart.inline_data.mime_type};base64,${imagePart.inline_data.data}` } },
                { type: 'text', text: textPart?.text || 'Analyze this image in detail.' }
            ] }];
            const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
                body: JSON.stringify({ model: 'meta-llama/llama-4-scout-17b-16e-instruct', messages, max_tokens: 1500 })
            });
            const groqData = await groqRes.json();
            if (!groqRes.ok) { res.writeHead(groqRes.status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: groqData.error || 'Groq error' })); return; }
            const text = groqData.choices?.[0]?.message?.content || 'No response.';
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }));
        } catch (e) { res.writeHead(500, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: e.message })); }
        return;
    }

    let urlPath = req.url.split('?')[0];
    if (urlPath === '/') urlPath = '/index.html';
    if (urlPath.endsWith('/')) urlPath += 'index.html';
    const filePath = path.join(__dirname, urlPath);
    const contentType = mimeTypes[path.extname(filePath).toLowerCase()] || 'text/plain';
    fs.readFile(filePath, (err, fileContent) => {
        if (err) {
            if (err.code === 'ENOENT') { res.writeHead(404, { 'Content-Type': 'text/html' }); res.end('<h1>404 Not Found</h1>'); }
            else { res.writeHead(500); res.end('Server Error'); }
        } else {
            // Subtly tighten the desktop/tablet frame without shrinking mobile into a card.
            const content = path.resolve(filePath) === path.resolve(__dirname, 'index.html')
                ? Buffer.from(fileContent.toString('utf8').replace('</head>', `<style id="usemee-compact-layout">\n.chat-container{max-width:430px;height:min(640px,calc(100dvh - 64px))}\n@media(max-width:768px){.chat-container{max-width:100%;height:100dvh}}\n@media(max-height:700px) and (min-width:769px){.chat-container{height:calc(100dvh - 32px)}}\n</style></head>`))
                : fileContent;
            res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
            res.end(content);
        }
    });
});

server.listen(PORT, '0.0.0.0', () => console.log(`Usemee running on port ${PORT}`));
