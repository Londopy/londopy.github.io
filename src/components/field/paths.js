// Only these pages have a copy under /field/; the blog, the API, the PGP key
// and the other sites on londo.me stay where they are.
const MIRRORED = /^\/(?:(?:projects\/[^/?#]+|resume|contact|about|now)\/)?(?:[?#].*)?$/;

export const toField = (path) => (MIRRORED.test(path) ? `/field${path}` : path);

// site links inside hand-written HTML (the writeups, the now page)
export const fieldLinks = (html) => html.replace(/href="(\/[^"]*)"/g, (_, path) => `href="${toField(path)}"`);

export const toGuide = (path) => path.replace(/^\/field(?=\/)/, "");
