/**
 * Transforms cheat sheet markdown / raw HTML into styled, responsive HTML.
 * Ensures that images (markdown, plain image links, or HTML tags) and links
 * are rendered as live images and clickable links.
 */
export const formatCheatSheetContent = (content) => {
  if (!content || typeof content !== 'string') return '';
  let html = content;

  // 1. Transform markdown image syntax: ![alt](url)
  html = html.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s\)]+)\)/gi, (match, alt, url) => {
    const caption = alt ? `<div class="text-muted small mt-1 text-center">${alt}</div>` : '';
    return `<div class="my-3 text-center"><img src="${url}" alt="${alt || 'Cheat Sheet Image'}" class="img-fluid rounded shadow-sm border" style="max-height: 480px; object-fit: contain; cursor: pointer;" onclick="window.open('${url}', '_blank')" />${caption}</div>`;
  });

  // 2. Transform standalone image URLs (on their own line or separated by spaces)
  // Supports .png, .jpg, .jpeg, .gif, .webp, .svg, and common image hosts
  const standaloneImageRegex = /(^|[\s\n>])(https?:\/\/[^\s<"'`]+(?:\.(?:png|jpe?g|gif|webp|svg|bmp)(?:\?[^\s<"'`]*)?|images\.unsplash\.com[^\s<"'`]*|i\.imgur\.com[^\s<"'`]*|res\.cloudinary\.com[^\s<"'`]*))([\s\n<]|$)/gi;
  html = html.replace(standaloneImageRegex, (match, prefix, url, suffix) => {
    return `${prefix}<div class="my-3 text-center"><img src="${url}" alt="Cheat Sheet Visual" class="img-fluid rounded shadow-sm border" style="max-height: 480px; object-fit: contain; cursor: pointer;" onclick="window.open('${url}', '_blank')" /></div>${suffix}`;
  });

  // 3. Transform markdown links: [text](url)
  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s\)]+)\)/gi, (match, text, url) => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-primary fw-semibold text-decoration-underline d-inline-flex align-items-center gap-1">${text} <i class="bi bi-box-arrow-up-right" style="font-size: 0.75em;"></i></a>`;
  });

  // 4. Enhance existing <img> tags with responsive bootstrap styling
  html = html.replace(/<img\s+([^>]*?)>/gi, (match, attrs) => {
    let newAttrs = attrs;
    if (!newAttrs.includes('class=')) {
      newAttrs += ' class="img-fluid rounded shadow-sm my-3 border"';
    } else if (!newAttrs.includes('img-fluid')) {
      newAttrs = newAttrs.replace(/class="([^"]*)"/i, 'class="$1 img-fluid rounded shadow-sm my-3 border"');
    }
    if (!newAttrs.includes('style=')) {
      newAttrs += ' style="max-height: 480px; object-fit: contain; cursor: pointer;"';
    }
    return `<img ${newAttrs} />`;
  });

  // 5. If content contains raw newlines but no block HTML tags, convert \n to <br/>
  if (!html.includes('<p>') && !html.includes('<div>') && !html.includes('<h') && !html.includes('<ul>') && !html.includes('<ol>')) {
    html = html.replace(/\n\n/g, '<br/><br/>').replace(/\n/g, '<br/>');
  }

  return html;
};
