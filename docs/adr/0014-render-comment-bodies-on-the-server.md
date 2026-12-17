# Render comment bodies on the server, before they reach the page

A comment's body is untrusted markdown written by a Student, and the only renderer that is safe for it, `renderComment` in `app/lib/comment-markdown.server.ts`, is server-only. So the loader renders every body to HTML before it leaves the server: a `RenderedComment` (`app/modules/lesson-viewer`) carries `bodyHtml` beside the raw `body`, and the raw markdown is used only to fill the edit box.

## Considered Options

- **Render in the browser.** Rejected: it would ship the sanitising renderer and its highlighter to every reader, and a second renderer on the client is a second place for stored XSS to get through.

## Consequences

The page injects `bodyHtml` with `dangerouslySetInnerHTML`, so any change to `renderComment` needs the same scrutiny as a change to the page. A comment edited in the browser shows its new HTML only once the server has rendered it.
