
const observerList: MutationObserver[] = []

/**
 * Run callback when a new element added to the document matches the selector.
 *
 * @param selector css selector string
 * @param callback callback function
 */
export function onAddition(selector: string, callback: (e: Element) => void) {
    let exclude = ".stashChecker, .stashCheckerSymbol"
    // Run on each element addition
    let observer = new MutationObserver((mutations) => {
        let addedElements = mutations
            .flatMap(m => Array.from(m.addedNodes))
            .filter(n => n.isElement())
            .map(n => n as Element)
        addedElements
            .filter(e => e.matches(selector))
            .concat(addedElements.flatMap(e => Array.from(e.querySelectorAll(selector))))
            .filter(e => !e.matches(exclude) && !e.parentElement?.matches(exclude))
            .forEach(callback);
    });
    // Observe the whole document: some sites (e.g. those using Turbo) navigate by replacing <body>,
    // so the new body and everything in it is added content
    observer.observe(document.documentElement, {childList: true, subtree: true});
    observerList.push(observer)
}

/**
 * Run the callback when the page replaces its <body> element, with the new body and the removed nodes.
 */
export function onBodyReplaced(callback: (body: HTMLElement, removed: Node[]) => void) {
    new MutationObserver((mutations) => {
        let added = mutations.flatMap(m => Array.from(m.addedNodes))
        let removed = mutations.flatMap(m => Array.from(m.removedNodes))
        added.filter(n => n instanceof HTMLBodyElement).forEach(body => callback(body as HTMLElement, removed))
    }).observe(document.documentElement, {childList: true});
}

export function clearObservers() {
    while (observerList.length > 0) observerList.pop()?.disconnect()
}
