// Pages archived on the Wayback Machine live at "https://web.archive.org/web/<timestamp>/<original URL>".
// The timestamp may carry a suffix like "id_" or "if_". Links in archived pages are rewritten the same way,
// either absolute or as "/web/<timestamp>/<original URL>". The archive's own script usually hands the
// original URLs to scripts on the page, so stripping them is only a fallback.
const archivePrefix = /^(https?:\/\/web\.archive\.org)?\/web\/\d{1,14}[a-z_]*\//i

export const isWayback = window.location.host === "web.archive.org"

/**
 * The original URL of an archived URL. Old captures may keep a default port ("http://example.com:80/").
 * Archived URLs can also lack the scheme ("/web/2017.../example.com/") or have a single slash after it.
 * Other URLs are returned unchanged.
 */
export function unarchived(url: string): string {
    if (!isWayback || !archivePrefix.test(url)) {
        return url
    }
    let original = url.replace(archivePrefix, "")
    original = /^https?:/i.test(original) ? original.replace(/^(https?:)\/*/i, "$1//") : `http://${original}`
    return original.replace(/^(https?:\/\/[^\/?#]+?):(80|443)(?=[\/?#]|$)/i, "$1")
}

/**
 * The location of the page, as the original site's URL for archived pages.
 */
export function pageLocation(): Location | URL {
    if (!isWayback) {
        return window.location
    }
    try {
        return new URL(unarchived(window.location.href))
    } catch {
        return window.location
    }
}
