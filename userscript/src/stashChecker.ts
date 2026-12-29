import {check} from "./check";
import {CheckOptions, Target} from "./dataTypes";
import {firstText} from "./utils";
import {isSiteBlocked} from "./settings/menu";
import {capitalized} from "./util/stringUtils";
import networks from "./networks.json";

export async function runStashChecker() {
    // Stop, if site block is configured
    if (await isSiteBlocked()) {
        console.info("Userscript is deactivated for this site. Activate in userscript menu.");
        return;
    }

    console.info("Running Stash Checker")
    let currentSite = () => window.location.href
    let closestUrl = (e: Element) => e.closest("a")?.href
    let directChildTextNode = (e: Element | null | undefined) => Array.from(e?.childNodes ?? []).find(n => n.isText() && !n.textContent?.isBlank())

    // Sites sharing a CMS are listed in networks.json and configured together as "network:<name>"
    let host = window.location.host
    let network = Object.entries(networks).find(([_, hosts]) => hosts.includes(host))?.[0]

    switch (network ? `network:${network}` : host) {
        case "www.iwara.tv": {
            // Video code in the URL
            let codeRegex = /(?<=video\/)([a-zA-Z0-9]+)(?=\/|$)/
            // Cut URL after code off
            let prepareUrl = (url: String | undefined) => {
                let match = url?.match(codeRegex)
                let end = (match?.index && match?.[0]?.length) ? match?.index + match?.[0]?.length : match?.index
                return url?.substring(0, end)
            }

            check(Target.Scene, ".page-video__details > .text--h1", {
                observe: true,
                urlSelector: _ => prepareUrl(currentSite()),
                codeSelector: () => window.location.pathname.match(codeRegex)?.[0]
            });
            check(Target.Scene, "a.videoTeaser__title", {
                observe: true,
                urlSelector: e => prepareUrl(closestUrl(e)),
                codeSelector: (e: Element) => e.getAttribute("href")?.match(codeRegex)?.[0]
            });
            break;
        }
        case "oreno3d.com": {
            check(Target.Scene, "h1.video-h1", {urlSelector: currentSite, titleSelector: null});
            check(Target.Scene, "a h2.box-h2", {titleSelector: null});
            break;
        }
        case "erommdtube.com": {
            check(Target.Scene, "h1.show__h1", {urlSelector: currentSite, titleSelector: null});
            check(Target.Scene, "h2.main__list-title", {titleSelector: null});
            break;
        }
        case "coomer.st":
        case "kemono.cr": {
            check(Target.Scene, "h1.post__title", {urlSelector: currentSite, titleSelector: null});
            check(Target.Scene, ".post-card > a[href*='/post/']", {titleSelector: null});
            break;
        }
        case "adultanime.dbsearch.net": {
            if (document.querySelector("article > section[id='info-table']") !== null) {
                check(Target.Scene, "div[id='main-inner'] > article > h2", {
                    urlSelector: currentSite,
                    codeSelector: _ => document.evaluate("//dt[text()='規格品番']/following-sibling::dd[1]/p/text()", document, null, XPathResult.STRING_TYPE, null)?.stringValue?.trim()
                });
            }
            check(Target.Scene, "div.item-info > :is(h4, h5) > a");
            break;
        }
        case "duga.jp": {
            if (window.location.pathname.startsWith("/ppv/") || window.location.pathname.startsWith("/month/")) {
                check(Target.Scene, "#contentsname.title", {
                    urlSelector: _ => currentSite().replace("/month/", "/ppv/"),
                    codeSelector: _ => document.querySelector("[itemprop='mpn']")?.textContent
                });
                check(Target.Studio, ".maintitle.multiple", {urlSelector: currentSite});
            } else if (window.location.pathname.startsWith("/search/=/performerid=")) {
                check(Target.Performer, ".performerdetail .name", {
                    urlSelector: currentSite,
                });
            }
            let displaySelector = (e: Element) => directChildTextNode(e.querySelector(".title"))
            let titleSelector = (e: Element) => directChildTextNode(e)?.textContent
            let sceneSelector = ".contentslist > a[href*='/ppv/'], .contentslist > a[href*='/month/'], .monthlylist > a[href*='/month/'], .sidemenu > a[href*='/ppv/']"

            check(Target.Scene, sceneSelector, {
                observe: true,
                urlSelector: e => e.closest("a")?.href?.replace("/month/", "/ppv/"),
                displaySelector: displaySelector,
                titleSelector: titleSelector
            });
            check(Target.Performer, ".sidemenu.actress > a[href*='/search/=/performerid=']", {
                observe: true,
                displaySelector: displaySelector,
                nameSelector: titleSelector
            });
            check(Target.Group, ".serieslist > a[href*='/search/=/seriesid=']", {
                observe: true,
                displaySelector: displaySelector,
                nameSelector: titleSelector
            });
            check(Target.Studio, ".newlabel a[href*='/ppv/']", {
                observe: true,
                displaySelector: e => directChildTextNode(e.querySelector("span")),
                nameSelector: e => directChildTextNode(e.querySelector("span"))?.textContent
            });
            break;
        }
        case "xcity.jp": {
            check(Target.Scene, "#program_detail_title", {
                urlSelector: currentSite,
                codeSelector: _ => document.getElementById("hinban")?.textContent
            });
            check(Target.Scene, ".x-itemBox", {
                observe: true,
                displaySelector: e => e.querySelector(".x-itemBox-title"),
                urlSelector: e => e.querySelector("a")?.href?.substringBefore("&"),
                titleSelector: e => e.querySelector("a")?.title
            });
            check(Target.Performer, "#avidolDetails", {
                urlSelector: _ => currentSite().split(/[?&]/)[0],
                nameSelector: e => e.querySelector(".photo img")?.getAttribute("alt") ?? firstText(e)
            });
            check(Target.Performer, "a[href^='/idol/detail/'][href$='/']", {observe: true});
            break;
        }
        case "xslist.org": {
            check(Target.Performer, "span[itemprop='name']", {urlSelector: currentSite});
            check(Target.Performer, "a[href*='/model/']");
            check(Target.Scene, "table#movices > tbody > tr", {
                urlSelector: null,
                codeSelector: e => e.querySelector("td:nth-child(1) > strong")?.textContent?.trim(),
                titleSelector: e => e.querySelector("td:nth-child(2)")?.textContent?.trim(),
            });
            break;
        }
        case "warashi-asian-pornstars.fr": {
            let nameSelector = (e: Element) => e.allTextRecursive()
                .flatMap(s => s.split(" "))
                .map(s => s.trim())
                .filter(s => !s.isEmpty() && !s.hasKanji() && !s.hasKana())
                .map(s => capitalized(s))
                .join(" ");

            check(Target.Performer, "#pornostar-profil [itemprop='name']", {urlSelector: currentSite, nameSelector});
            check(Target.Performer, "figcaption a[href*='/s-2-0/'], figcaption a[href*='/s-3-0/']", {
                displaySelector: e => Array(null, "(read more)", "(lire la suite)").includes(e.textContent) ? null : e,
                nameSelector
            });
            break;
        }
        case "www.animecharactersdatabase.com":
            check(Target.Performer, "a[href*='characters.php']:not([href*='_']):not([href*='series'])");
            break;
        case "www.iafd.com": {
            if (window.location.pathname.startsWith("/person.rme/id=")) {
                check(Target.Performer, "h1", {urlSelector: currentSite});
            } else if (window.location.pathname.startsWith("/title.rme/id=")) {
                check(Target.Scene, "h1", {urlSelector: currentSite});
            }
            check(Target.Performer, "a[href*='/person.rme/id=']");
            check(Target.Scene, "a[href*='/title.rme/id=']");
            check(Target.Studio, "a[href*='/studio.rme/studio=']");
            break;
        }
        case "www.imdb.com": {
            if (window.location.pathname.startsWith("/title/")) {
                // Scene page
                check(Target.Scene, "[data-testid='hero__pageTitle'] > span[data-testid='hero__primary-text']", {
                    urlSelector: _ => currentSite().substringBefore("?")
                });
            } else if (window.location.pathname.startsWith("/name/")) {
                // Person page
                check(Target.Performer, "[data-testid='hero__pageTitle'] > span[data-testid='hero__primary-text']", {
                    urlSelector: _ => currentSite().substringBefore("?")
                });
            }
            // Featured today
            check(Target.Scene, "a.ipc-slate-card__title[data-testid='title']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // More like this
            check(Target.Scene, "a > span[data-testid='title']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // All cast
            check(Target.Performer, "li[data-testid='name-credits-list-item'] a[href^='/name/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // Top Cast
            check(Target.Performer, "a[data-testid='title-cast-item__actor'][href^='/name/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // Details People list
            check(Target.Performer, "li[data-testid='title-pc-principal-credit'] > div a[href^='/name/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // Born Today
            check(Target.Performer, "div[data-testid='name-born-today-card']", {
                observe: true,
                displaySelector: e => e.querySelector("div[data-testid='born-today-name']"),
                nameSelector: e => e.querySelector("div[data-testid='born-today-name']")?.textContent?.trim(),
                urlSelector: e => e.querySelector("a")?.href?.substringBefore("?"),
            });
            // Trending People
            check(Target.Performer, "div[data-testid='popular-celebrity-card']", {
                observe: true,
                displaySelector: e => e.querySelector("div[data-testid='popular-celebrity-name-text']"),
                nameSelector: e => e.querySelector("div[data-testid='popular-celebrity-name-text']")?.textContent?.trim(),
                urlSelector: e => e.querySelector("a")?.href?.substringBefore("?"),
            });
            // Recently Viewed (Scene)
            check(Target.Scene, "div[data-testid='shoveler-items-container'] > div > a[href^='/title/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // Recently Viewed (Person)
            check(Target.Performer, "div[data-testid='shoveler-items-container'] > div > a[href^='/name/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // Top box office
            check(Target.Scene, "div[data-testid='feature-row-top-box-office'] a[href^='/title/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // Coming Soon
            check(Target.Scene, "div.ipc-slate-card__content > div > a[href^='/title/']", {
                observe: true,
                displaySelector: e => e.querySelector("div.ipc-slate-card__title-text"),
                nameSelector: e => e.querySelector("div.ipc-slate-card__title-text")?.textContent?.trim(),
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // Person - Upcoming, Previous
            check(Target.Scene, "a.ipc-metadata-list-summary-item__t[href^='/title/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // Personal Details
            check(Target.Performer, "a.ipc-metadata-list-item__list-content-item--link[href^='/name/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // Known for
            check(Target.Scene, "a.ipc-primary-image-list-card__title[href^='/title/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            break;
        }
        case "javdb.com": {
            check(Target.Scene, ".video-detail > h2", {
                urlSelector: currentSite,
                titleSelector: e => e.querySelector("strong.current-title")?.textContent?.trim(),
                codeSelector: _ => {
                    let xpath = document.evaluate("//div/strong[text()='ID:']/following-sibling::span[1]//text()", document, null, XPathResult.ORDERED_NODE_ITERATOR_TYPE, null)
                    let first = xpath.iterateNext()?.textContent
                    let second = xpath.iterateNext()?.textContent
                    return (first && second) ? first + second : first
                },
            });
            if (window.location.pathname.startsWith("/v/")) {
                check(Target.Scene, "a[href^='/v/'] > .video-number", {
                    titleSelector: e => e.parentElement?.title?.trim(),
                    codeSelector: e => e.textContent?.trim(),
                })
            } else {
                check(Target.Scene, "a[href^='/v/'] > .video-title", {
                    titleSelector: e => e.parentElement?.title?.trim(),
                    codeSelector: e => e.querySelector("strong")?.textContent?.trim(),
                })
            }
            break;
        }
        case "theporndb.net": {
            let stashIdSelector = (_: Element) => document.querySelector("div[name='UUID'] > div > div.flex")?.textContent?.trim();
            // Alternative endpoint url. Query both the default and this one.
            let stashIdEndpoint = "https://api.theporndb.net/graphql";
            check(Target.Performer, "div.pl-4 > h2", {
                observe: true,
                displaySelector: e => window.location.pathname.startsWith("/performers/") ? e : null,
                urlSelector: currentSite,
                stashIdSelector
            });
            check(Target.Performer, "div.pl-4 > h2", {
                observe: true,
                displaySelector: e => window.location.pathname.startsWith("/performers/") ? e : null,
                urlSelector: null,
                nameSelector: null,
                stashIdSelector,
                stashIdEndpoint
            });
            check(Target.Scene, "div.flex.justify-between > h2", {
                observe: true,
                displaySelector: e => window.location.pathname.startsWith("/scenes/") || window.location.pathname.startsWith("/jav/") ? e : null,
                urlSelector: currentSite,
                stashIdSelector
            });
            check(Target.Scene, "div.flex.justify-between > h2", {
                observe: true,
                displaySelector: e => window.location.pathname.startsWith("/scenes/") || window.location.pathname.startsWith("/jav/") ? e : null,
                urlSelector: null,
                titleSelector: null,
                stashIdSelector,
                stashIdEndpoint
            });
            check(Target.Group, "div.flex.justify-between > h2", {
                observe: true,
                displaySelector: e => window.location.pathname.startsWith("/movies/") ? e : null,
                urlSelector: currentSite,
                stashIdSelector
            });
            check(Target.Group, "div.flex.justify-between > h2", {
                observe: true,
                displaySelector: e => window.location.pathname.startsWith("/movies/") ? e : null,
                urlSelector: null,
                nameSelector: null,
                stashIdSelector,
                stashIdEndpoint
            });
            check(Target.Performer, "a[href^='https://theporndb.net/performers/']", {observe: true});
            check(Target.Scene, "a[href^='https://theporndb.net/scenes/'], a[href^='https://theporndb.net/jav/']", {observe: true});
            check(Target.Group, "a[href^='https://theporndb.net/movies/']", {observe: true});
            break;
        }
        case "www.javlibrary.com": {
            let searchParams = new URLSearchParams(window.location.search)
            check(Target.Scene, "div#video_title", {
                urlSelector: _ => currentSite().replace(/videoreviews\.php.*$/, searchParams.get("v") + ".html"),
                codeSelector: _ => document.querySelector("div#video_id td.text")?.textContent?.trim(),
                titleSelector: e => firstText(e)?.substringAfter(" "),
            });
            if (searchParams.has("list")) {
                // list view
                check(Target.Scene, ".video a[href^='./jav'], .title a[href^='./jav']", {
                    observe: true,
                    urlSelector: e => closestUrl(e)?.substringBefore("&"),
                    codeSelector: e => e.getAttribute("title")?.substringBefore(" "),
                    titleSelector: e => e.getAttribute("title")?.substringAfter(" "),
                });
            } else {
                // thumbnail view
                check(Target.Scene, ".video a[href^='./jav']", {
                    observe: true,
                    urlSelector: e => closestUrl(e)?.substringBefore("&"),
                    codeSelector: e => e.querySelector("div.id")?.textContent?.trim(),
                    titleSelector: e => e.querySelector("div.title")?.textContent?.trim() ?? firstText(e),
                });
            }
            // best reviews
            check(Target.Scene, ".comment strong > a[href^='videoreviews.php?v=jav']", {
                urlSelector: e => {
                    let url = closestUrl(e)
                    let page = new URLSearchParams(url?.substringAfter("?")).get("v") + ".html"
                    return url?.replace(/videoreviews\.php.*$/, page)
                },
                codeSelector: e => firstText(e)?.substringBefore(" "),
                titleSelector: e => firstText(e)?.substringAfter(" "),
            });
            break;
        }
        case "r18.dev": {
            check(Target.Scene, "#video-info > #title", {
                observe: true,
                urlSelector: currentSite,
                codeSelector: _ => firstText(document.querySelector("#dvd-id")),
            });
            check(Target.Scene, ".video-label > a[href*='/movies/detail/']", {
                observe: true,
                codeSelector: firstText,
            });
            break;
        }
        case "www.manyvids.com": {
            if (window.location.pathname.startsWith("/Video/")) {
                // The h1 on a video page is the video title
                check(Target.Scene, "h1", {
                    observe: true,
                    urlSelector: currentSite,
                    codeSelector: () => window.location.pathname.split("/")[2],
                });
            } else {
                check(Target.Studio, "h1", {
                    observe: true,
                    urlSelector: currentSite,
                });
            }
            check(Target.Studio, "a[href^='/Profile/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.replace(/Store\/Videos$/, ""),
            });
            check(Target.Scene, "a[href^='/Video/']", {
                observe: true,
                codeSelector: e => e.getAttribute("href")?.split("/")?.[2],
                urlSelector: e => e.getAttribute("href")
            });
            break;
        }
        case "www.minnano-av.com": {
            if (/actress\d{1,6}/.test(window.location.pathname)) {
                check(Target.Performer, "h1", {
                    urlSelector: _ => currentSite().substringBefore("?"),
                });
            }
            check(Target.Performer, "a[href*='actress']:not([href*='list']):not([href*='.php']):not([href*='http'])", {
                urlSelector: e => closestUrl(e)?.substringBefore("?"),
            });
            break;
        }
        case "fc2ppvdb.com": {
            let prefix = "FC2-PPV-";
            if (/articles\//.test(window.location.pathname)) {
                check(Target.Scene, "main h2.title-font", {
                    observe: true,
                    codeSelector: _ => `${prefix}${window.location.pathname.substringAfter("articles/")}`,
                    urlSelector: _ => currentSite(),
                });
                check(Target.Studio, "main h2.title-font ~ div a[href*='writers/']", {observe: true});
                check(Target.Performer, "main h2.title-font ~ div a[href*='actresses/']", {observe: true});
            }
            check(Target.Scene, "a[href*='articles/'][title]", {
                observe: true,
                codeSelector: e => `${prefix}${e.getAttribute("href")?.substringAfter("articles/")}`,
            });
            check(Target.Studio, "a[href*='writers/'][title]", {observe: true});
            check(Target.Performer, "a[href*='actresses/'][title]", {observe: true});
            break;
        }
        case 'www.avbase.net': {
            check(Target.Performer, "a[href*='/talents/']:not([href*='on_sale']):not([href*='page='])", {observe: true});
            check(Target.Scene, "div:not(.bg-base-100) > a[href*='/works/']:not([href*='/works/date']):not([href*='/edit'])", {
                observe: true,
                codeSelector: e => e.getAttribute("href")?.substringAfter(":") || e.getAttribute("href")?.substringAfter("works/"),
            });
            check(Target.Studio, "a[href*='/makers/']:not([href*='page='])", {observe: true});
            check(Target.Studio, "a[href*='/labels/']:not([href*='page='])", {observe: true});
            check(Target.Group, "a[href*='/series/']:not([href*='page='])", {observe: true});
            if (/talents\//.test(window.location.pathname)) {
                check(Target.Performer, "h1:first-child", {observe: true})
            }
            if (/works\//.test(window.location.pathname)) {
                check(Target.Scene, "h1:first-child", {
                    observe: true,
                    codeSelector: _ => currentSite().substringAfter("works/")?.substringAfter(":") || currentSite().substringAfter("works/"),
                })
            }
            if (/makers\/|labels\//.test(window.location.pathname)) {
                check(Target.Studio, "h1:first-child", {observe: true})
            }
            if (/series\//.test(window.location.pathname)) {
                check(Target.Group, "h1:first-child", {observe: true})
            }
            break;
        }
        case "www.indexxx.com": {
            check(Target.Performer, "h1[id='model-name']", {urlSelector: currentSite});
            check(Target.Performer, "a[class^='modelLink'][href*='/m/'] > span", {observe: true});
            break;
        }
        case "www.thenude.com": {
            check(Target.Performer, "span.model-name", {urlSelector: currentSite});
            check(Target.Performer, "a.model-name, a.model-title, a[data-img*='/models/']", {observe: true});
            break;
        }
        case "www.data18.com": {
            check(Target.Scene, "a[href^='https://www.data18.com/scenes/']:not([href*='#'])", {
                observe: true,
                titleSelector: e => e.getAttribute("title")?.trim()
            });
            check(Target.Group, "a[href^='https://www.data18.com/movies/']:not([href*='#']):not([href$='/movies/series']):not([href$='/movies/showcases'])", {
                observe: true,
                nameSelector: e => e.getAttribute("title")?.trim()
            });
            let exclude = ":not([href*='/pairings']):not([href*='/studio']):not([href*='/virtual-reality']):not([href*='/scenes']):not([href*='/movies']):not([href*='/tags']):not([title$=' Home'])"
            check(Target.Performer, `a[href^='https://www.data18.com/name/']${exclude}`, {observe: true});
            if (window.location.pathname === "/names/pornstars") {
                check(Target.Performer, `a[href^='https://www.data18.com/name/']${exclude}`, {
                    observe: true,
                    displaySelector: e => e.parentElement?.querySelector("div"),
                    nameSelector: e => e.getAttribute("title")
                })
            }
            break;
        }
        case "www.adultfilmdatabase.com": {
            check(Target.Performer, "h1.w3-opacity", {
                displaySelector: e => window.location.pathname.startsWith("/actor/") ? e : null,
                urlSelector: currentSite
            });
            check(Target.Scene, "h1[itemprop='name']", {urlSelector: currentSite});
            check(Target.Studio, "h1.w3-opacity", {
                displaySelector: e => window.location.pathname.startsWith("/studio/") ? e : null,
                urlSelector: currentSite
            });
            check(Target.Studio, "a[href^='/studio/']", {observe: true});
            check(Target.Performer, "a[href^='/actor/']", {
                observe: true,
                displaySelector: e => firstText(e) === "as performer" ? null : e
            });
            check(Target.Scene, "a[href^='/video/']", {
                observe: true,
                titleSelector: e => e.getAttribute("title")?.trim() ?? firstText(e)
            });
            break;
        }
        case "www.brazzers.com": {
            check(Target.Scene, "h2[class='sc-1b6bgon-3 iTXrhy font-secondary']", {
                observe: true,
                urlSelector: currentSite
            });
            check(Target.Scene, "a[href*='/video/'", {observe: true});
            check(Target.Performer, "h2[class='sc-ebvhsz-1 fLnSSs font-secondary']", {
                observe: true,
                urlSelector: currentSite
            });
            check(Target.Performer, "a[href*='/pornstar/'", {observe: true});
            break;
        }
        case "hobby.porn": {
            check(Target.Performer, "a[href*='/model/']:not([href*='modelInfo'])", {
                urlSelector: e => closestUrl(e)?.match(/\/model\/[^\/]+\/\d+$/)?.[0],
                nameSelector: e => firstText(e)?.replace("porn", "")?.replace("videos", "")?.trim()
            });
            check(Target.Performer, "h1", {nameSelector: e => firstText(e)?.replace("Free Amateur Porn - Hobby.porn", "").substringBefore("porn videos")?.trim()});
            check(Target.Performer, "#tab_info > div.model-info > div > b");
            check(Target.Scene, "h1[itemprop='name']", {urlSelector: currentSite});
            check(Target.Scene, "div[class*='item item-video item-lozad'] a[href*='hobby.porn/video/'] div.title-holder", {observe: true});
            break;
        }
        case "www.pornhub.com": {
            check(Target.Performer, "[class*='pcVideoListItem'] a[href*='/model/'], [class*='pcVideoListItem'] a[href*='/pornstar/']");
            check(Target.Performer, "h1[itemprop='name']", {urlSelector: currentSite});
            check(Target.Performer, "span.pornStarName.performerCardName, div.userCardNameBlock, span.usernameBadgesWrapper");
            check(Target.Performer, "div.modelVideosTitle, div.subHeaderOverrite > h2", {
                urlSelector: currentSite,
                nameSelector: e => firstText(e)?.substringBefore("'s")?.trim()
            });
            check(Target.Studio, "[class*='pcVideoListItem'] a[href*='/channels/']");
            check(Target.Studio, "[id='channelsProfile'] h1", {urlSelector: currentSite});
            check(Target.Scene, "div.videoUList span.title a[href*='/view_video.php?viewkey=']", {observe: true});
            check(Target.Scene, "h1.title", {urlSelector: currentSite})
            check(Target.Scene, "[class*='pcVideoListItem'] span.title a[href*='/view_video.php?viewkey=']", {observe: true})
            break;
        }
        case "www.clips4sale.com": {
            let hrefStudio = "[href^='/studio/']";
            check(Target.Studio, "h1[data-testid*='studio-title']", {urlSelector: currentSite});
            check(Target.Studio, `a[data-testid*='studio-link']${hrefStudio}, a[data-testid*='clip-page-clipCategory']${hrefStudio}`, {urlSelector: e => closestUrl(e)?.substringBefore("/Cat")});
            check(Target.Studio, `a[data-testid*='clip-category-link']${hrefStudio}, a[data-testid*='clip-studio']${hrefStudio}, a[data-testid*='studioAnchor']${hrefStudio}, div[data-testid*='categoryTopStores'] a${hrefStudio}`, {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("/Cat")
            });
            if (window.location.pathname.startsWith("/clips/page/studios")) {
                check(Target.Studio, `a${hrefStudio}`, {observe: true});
            }
            check(Target.Scene, "h1[data-testid*='clip-page-clipTitle']", {urlSelector: currentSite});
            check(Target.Scene, `a[data-testid*='clip-link']${hrefStudio}, a[data-testid*='clipCard-titleAnchor']${hrefStudio}`, {observe: true});
            break;
        }
        case "www.babepedia.com": {
            check(Target.Performer, "h1#babename", {urlSelector: currentSite});
            check(Target.Performer, "a[href*='/babe/']", {observe: true});
            break;
        }
        case "www.freeones.com": {
            check(Target.Performer, "a[href$='/feed'] [data-test='subject-name'], a[href$='/feed'] .profile-image + p", {
                urlSelector: e => closestUrl(e)?.replace(/\/feed$/, "").replace(/\/[a-z]{2}\//, "/")
            });
            break;
        }
        case "shemalestardb.com": {
            check(Target.Performer, "h2[id='star-name']", {urlSelector: currentSite});
            check(Target.Performer, "figcaption > a[href*='/stars/']");
            break;
        }
        case "onlyfans.com": {
            check(Target.Performer, "div.b-username > div.g-user-name", {observe: true, urlSelector: currentSite});
            check(Target.Performer, "a.b-username > div.g-user-name", {observe: true});
            break;
        }
        case "fansly.com": {
            check(Target.Performer, "a.username-wrapper > div > span.display-name", {
                observe: true,
                urlSelector: currentSite
            });
            check(Target.Performer, "a.username-wrapper > div > span.user-name", {
                urlSelector: _ => currentSite().replace("/^@/", "")
            });
            break;
        }
        case "network:vixen": {
            check(Target.Scene, 'a[data-test-component="TitleLink"]', {observe: true});
            check(Target.Scene, 'h1[data-test-component="VideoTitle"]', {observe: true});
            check(Target.Performer, "a[href*='/performers/']", {observe: true});
            break;
        }
        case "network:wow": {
            check(Target.Scene, "article a header span");
            check(Target.Performer, "a[href*='/actor/']");
            break;
        }
        case "network:metart": {
            check(Target.Scene, "a[href*='/movie']:not(.tab):not(:has(.update-stream-card))", {observe: true});
            check(Target.Gallery, "a[href*='/gallery/']:not(.page-button):not(:has(.update-stream-card))", {observe: true});
            check(Target.Performer, "a[href*='/model/']:not([href*='/movie']):not([href*='/gallery/']):not(.page-button):not(.tab):not(:has(.update-stream-card))", {observe: true});

            const updateCardSelector = (e: Element) => e.querySelector('.card-information-title');
            check(Target.Scene, "a[href*='/movie']:not(.tab):has(.update-stream-card)", {
                observe: true,
                titleSelector: e => updateCardSelector(e)?.textContent?.substringAfter(" - "),
                displaySelector: updateCardSelector
            });
            check(Target.Gallery, "a[href*='/gallery/']:not(.page-button):has(.update-stream-card)", {
                observe: true,
                titleSelector: e => updateCardSelector(e)?.textContent?.substringAfter(" - "),
                displaySelector: updateCardSelector
            });
            check(Target.Performer, "a[href*='/model/']:not([href*='/movie']):not([href*='/gallery/']):not(.page-button):not(.tab):has(.update-stream-card)", {
                observe: true,
                nameSelector: e => updateCardSelector(e)?.textContent?.substringBefore(" - "),
                displaySelector: updateCardSelector
            });
            break;
        }
        case "www.hegre.com": {
            check(Target.Scene, "#content-overlay .for-film .title > h1", {
                observe: true,
                urlSelector: _ => currentSite().substringBefore('?')
            });
            if (window.location.pathname.startsWith("/models/")) {
                check(Target.Performer, ".profile > h2", {
                    observe: true,
                    urlSelector: _ => currentSite().substringBefore('?')
                });
            }
            check(Target.Gallery, "#content-overlay .for-gallery .title > h1", {
                observe: true,
                urlSelector: _ => currentSite().substringBefore('?')
            });

            check(Target.Scene, "a.playable:not(.artwork):is([href*='/films/'],[href*='/massage/'],[href*='/sexed/'])", {
                observe: true,
                urlSelector: e => e.closest("a")?.href?.substringBefore('?'),
                titleSelector: e => directChildTextNode(e.querySelector('h4'))?.textContent?.trim(),
                displaySelector: e => directChildTextNode(e.querySelector('h4'))
            });
            check(Target.Performer, "a[href*='/models/']:not(.filter):not([href*='#'])", {
                observe: true,
                urlSelector: e => e.closest("a")?.href?.substringBefore('?')
            });
            check(Target.Gallery, "a[href*='/photos/']:not([href*='#'])", {
                observe: true,
                urlSelector: e => e.closest("a")?.href?.substringBefore('?')
            });
			check(Target.Scene, "a.open-in-content-overlay:not(.playable):is([href*='/films/'],[href*='/massage/'])", {
				observe: true,
				urlSelector: e => e.closest("a")?.href?.substringBefore('?'),
				titleSelector: e => e.querySelector('.details strong')?.textContent?.trim(),
				displaySelector: e => e.querySelector('.details strong')
			});
			check(Target.Scene, "a[href*='/sexed/']:not(.playable)", {
				observe: true,
				urlSelector: e => e.closest("a")?.href?.substringBefore('?'),
				titleSelector: e => (e.querySelector('.details strong') ?? e.closest('.item')?.querySelector('h5'))?.textContent?.trim(),
				displaySelector: e => e.querySelector('.details strong') ?? e.closest('.item')?.querySelector('h5') as Element | undefined
			});
            break;
        }
        case "puffynetwork.com":
        case "www.puffynetwork.com":
        case "members.puffynetwork.com": {
            // Detail page — scene title heading; strip fragment so #set on gallery view doesn't break matching
            check(Target.Scene, "h2.title span", {
                observe: true,
                urlSelector: _ => currentSite().substringBefore('#')
            });
            // Figure cards — performer, name from <a title="...">
            check(Target.Performer, "figure a[href*='/girls/']", {
                observe: true,
                nameSelector: e => e.getAttribute("title"),
                displaySelector: e => e.closest("figure")?.querySelector("figcaption > strong")
            });
            // Scene listing cards — image-wrapper link, title from sibling text node
            check(Target.Scene, "a.image-wrapper[href^='/videos/']", {
                observe: true,
                titleSelector: e => directChildTextNode(e.closest("li")?.querySelector("strong.col-xs-7"))?.textContent?.trim(),
                displaySelector: e => directChildTextNode(e.closest("li")?.querySelector("strong.col-xs-7"))
            });
            // Scene listing cards — in-card performer link
            check(Target.Performer, "strong.col-xs-7 a[href*='/girls/']", {
                observe: true
            });
            break;
        }
        case "www.pornteengirl.com": {
            check(Target.Performer, "a[href*='/model/']", {
                nameSelector: e => firstText(e)?.replace(/\([^()]*\)$/, "")?.trimEnd()
            });
            break;
        }
        case "gayeroticvideoindex.com": {
            if (window.location.pathname.startsWith("/performer/")) {
                check(Target.Performer, "[id='data'] h1", {urlSelector: currentSite});
            } else if (window.location.pathname.startsWith("/episode/")) {
                check(Target.Scene, "[id='data'] h1", {urlSelector: currentSite});
            } else if (window.location.pathname.startsWith("/video/")) {
                check(Target.Group, "[id='data'] h1", {urlSelector: currentSite});
            }
            check(Target.Performer, "a[href*='performer/']", {observe: true});
            check(Target.Scene, "a[href*='episode/']", {observe: true});
            check(Target.Group, "a[href*='video/']", {observe: true});
            break;
        }
        case "pmvhaven.com": {
            check(Target.Scene, "h1.font-bold", {
                observe: true,
                displaySelector: e => window.location.pathname.startsWith("/video/") ? e : null,
                urlSelector: currentSite
            });
            check(Target.Scene, "a[href^='/video/'] h3, a[href^='/video/'] h4", {observe: true});
            check(Target.Studio, "h1.font-bold", {
                observe: true,
                displaySelector: e => (window.location.pathname.startsWith("/creator/") || window.location.pathname.startsWith("/users/")) ? e : null,
                urlSelector: currentSite
            });
            check(Target.Studio, "a[href^='/creator/'] h3, a[href^='/users/'] h3, [class*='group/uploader'] span", {observe: true});
            break;
        }
        case "fansdb.cc":
        case "fansdb.xyz":
        case "javstash.org":
        case "pmvstash.org":
        case "stashdb.org": {
            // These buttons are only visible with edit permissions.
            let exclude = ":not(a[href$='/add']):not(a[href$='/edit']):not(a[href$='/merge']):not(a[href$='/delete'])";
            let stashBoxDefault: CheckOptions = {
                observe: true,
                urlSelector: null,
                titleSelector: null,
                nameSelector: null
            }

            // noinspection Annotator
            function findId(string?: string): undefined | string {
                return string?.match(/\p{Hex}{8}-\p{Hex}{4}-\p{Hex}{4}-\p{Hex}{4}-\p{Hex}{12}/u)?.[0]
            }

            check(Target.Scene, "div.scene-info.card h3 > span", {
                ...stashBoxDefault,
                stashIdSelector: () => findId(currentSite()),
            });
            check(Target.Scene, `a[href^='/scenes/']${exclude}, a[href^='https://${currentSite()}/scenes/']${exclude}`, {
                ...stashBoxDefault,
                stashIdSelector: (e) => findId(closestUrl(e)),
            });
            check(Target.Performer, "div.PerformerInfo div.card-header h3 > span", {
                ...stashBoxDefault,
                stashIdSelector: () => findId(currentSite()),
            });
            check(Target.Performer, `a[href^='/performers/']${exclude}, a[href^='https://${currentSite()}/performers/']${exclude}`, {
                ...stashBoxDefault,
                stashIdSelector: (e) => findId(closestUrl(e)),
            });
            check(Target.Studio, ".studio-title > h3 > span", {
                ...stashBoxDefault,
                stashIdSelector: () => findId(currentSite()),
            });
            check(Target.Studio, `a[href^='/studios/']${exclude}, a[href^='https://${currentSite()}/studios/']${exclude}`, {
                ...stashBoxDefault,
                stashIdSelector: (e) => findId(closestUrl(e)),
            });
            check(Target.Tag, ".MainContent > .NarrowPage h3 > span", {
                ...stashBoxDefault,
                displaySelector: e => window.location.pathname.startsWith("/tags/") ? e : null,  // only on tag page
                stashIdSelector: () => findId(currentSite()),
            });
            check(Target.Tag, `a[href^='/tags/']${exclude}, a[href^='https://${currentSite()}/tags/']${exclude}`, {
                ...stashBoxDefault,
                displaySelector: e => window.location.pathname === "/tags" ? e : null,  // only on overview page
                stashIdSelector: (e) => findId(closestUrl(e)),
            });
            break;
        }
		case "playboyplus.com":
		case "members.playboyplus.com":
		case "www.playboyplus.com": {
			check(Target.Scene, "a[href*='/en/update/']:has(.Icon-Video)", {
				observe: true,
				urlSelector: e => e.closest("a")?.href?.substringBefore('?'),
				titleSelector: e => e.querySelector('.Card-Info-Title')?.textContent?.trim(),
				displaySelector: e => e.querySelector('.Card-Info-Title')
			});
			check(Target.Gallery, "a[href*='/en/update/']:has(.Icon-Picture)", {
				observe: true,
				urlSelector: e => e.closest("a")?.href?.substringBefore('?'),
				titleSelector: e => e.querySelector('.Card-Info-Title')?.textContent?.trim(),
				displaySelector: e => e.querySelector('.Card-Info-Title')
			});
			check(Target.Performer, "a[href*='/en/model/view/']", {
				observe: true,
				urlSelector: e => e.closest("a")?.href?.substringBefore('?'),
				   nameSelector: e => e.querySelector('.ActorThumb-Card-Name-Text')?.textContent?.trim() ?? e.getAttribute('title') ?? e.textContent?.trim(),
                displaySelector: e => e.querySelector('.ActorThumb-Card-Name-Text') ?? e
			});
			if (window.location.pathname.startsWith('/en/model/view/')) {
				check(Target.Performer, "h1.Title", {
					observe: true,
					urlSelector: _ => currentSite().substringBefore('?')
				});
			}
			// Note: <title> tag prepends "Pics from" and is unreliable - use h1 instead
			if (window.location.pathname.startsWith('/en/update/')) {
				check(Target.Scene, "h1.TitleBlock-Title", {
					observe: true,
					urlSelector: _ => currentSite().substringBefore('?')
				});
				check(Target.Gallery, "h1.TitleBlock-Title", {
					observe: true,
					urlSelector: _ => currentSite().substringBefore('?')
				});
			}
			break;
		}
        case "futilestruggles.com":
        case "www.futilestruggles.com": {
            // Normalize to the URL format linked throughout the site, e.g. "/trial/gallery.php?id=2694&type=vids"
            let sceneUrl = (url: string | undefined) => {
                let id = url?.match(/\/gallery\.php\?(?:.*&)?id=(\d+)/)?.[1]
                return id ? `https://www.futilestruggles.com/trial/gallery.php?id=${id}&type=vids` : undefined
            }
            let performerUrl = (url: string | undefined) => {
                let id = url?.match(/\/sets\.php\?(?:.*&)?id=(\d+)/)?.[1]
                return id ? `https://www.futilestruggles.com/trial/sets.php?id=${id}` : undefined
            }
            if (window.location.pathname.endsWith("/gallery.php")) {
                check(Target.Scene, "div.title_bar > span", {
                    urlSelector: _ => sceneUrl(currentSite())
                });
            } else if (window.location.pathname.endsWith("/sets.php")) {
                check(Target.Performer, "div.title_bar > span.title_bar_hilite", {
                    urlSelector: _ => performerUrl(currentSite())
                });
            }
            // Update cards on the front page, search results, performer pages and related scenes
            check(Target.Scene, "div.update_details > a[href*='gallery.php?id=']:not(:has(img))", {
                observe: true,
                urlSelector: e => sceneUrl(closestUrl(e))
            });
            // Performer cards on the performer list ("/trial/sets.php", also filtered, e.g. "?sw=o&s=n")
            check(Target.Performer, "div.update_details > a[href*='sets.php?id=']:not(:has(img))", {
                observe: true,
                urlSelector: e => performerUrl(closestUrl(e))
            });
            check(Target.Performer, "span.update_models > a[href*='sets.php?id=']", {
                observe: true,
                urlSelector: e => performerUrl(closestUrl(e))
            });
            break;
        }
        case "network:paysitemanager": {
            let path = window.location.pathname
            if (path.startsWith("/updates/")) {
                check(Target.Scene, "h1", {
                    urlSelector: _ => currentSite().substringBefore('?')
                });
            } else if (path.startsWith("/models/")) {
                // Some sites show a bio with the name, others only a "<name> videos" heading
                if (document.querySelector(".modelBioInfo > h1")) {
                    check(Target.Performer, ".modelBioInfo > h1", {
                        urlSelector: _ => currentSite().substringBefore('?'),
                        nameSelector: e => document.querySelector(".modelBioPic img")?.getAttribute("alt") ?? firstText(e)
                    });
                } else {
                    check(Target.Performer, ".modelArea .videoArea > .subTitle", {
                        urlSelector: _ => currentSite().substringBefore('?'),
                        nameSelector: e => firstText(e)?.replace(/ videos$/i, "")
                    });
                }
            }
            // Scene cards on the front page, update lists, search results, performer and scene pages
            check(Target.Scene, ":is(.videoBlock, .videoBlock-sm) h3 > a[href*='/updates/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore('?')
            });
            // Performer links on scene cards, performer cards and scene pages
            check(Target.Performer, ":is(.videoBlock, .videoBlock-sm) .modelName > a[href*='/models/'], .modelBlock h3 > a[href*='/models/'], div.models li > a[href*='/models/']", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore('?')
            });
            break;
        }
        case "bondagejunkies.com":
        case "www.bondagejunkies.com": {
            // Updates have a number, which is the scene code. An update's page is "/<number>"; before there were such
            // pages, updates were found by searching for their number ("/updates?s=<number>"), which CommunityScrapers
            // still saves as the URL. Codes are plain numbers, so only match codes of Bondage Junkies scenes.
            let sceneUrls = (code: string | undefined) => code
                ? [`https://bondagejunkies.com/${code}`, `https://bondagejunkies.com/updates?s=${code}`]
                : undefined
            let studioNameSelector = () => "Bondage Junkies"
            // Update pages, lists and search results: the title, next to a byliner "#2128  2026-12-18"
            let updateCode = (e: Element) => e.parentElement?.nextElementSibling?.querySelector(".byliner")
                ?.textContent?.match(/#(\d+)/)?.[1]
            check(Target.Scene, "h1.updatetitle", {
                urlSelector: e => sceneUrls(updateCode(e)),
                codeSelector: updateCode,
                studioNameSelector
            });
            // "You might also like" cards link to update pages ("/1967") and show the title
            let linkCode = (e: Element) => closestUrl(e)?.match(/\/(\d+)\/?$/)?.[1]
            check(Target.Scene, "a.morelike-card", {
                urlSelector: e => sceneUrls(linkCode(e)),
                codeSelector: linkCode,
                studioNameSelector
            });
            break;
        }
        case "network:xsiteability": {
            // Scene links may carry an extra "&user=<site>" parameter. Normalize to "/x-new/new-set.php?setid=<id>"
            let sceneUrl = (url: string | undefined) => {
                let id = url?.match(/\/new-set\.php\?(?:.*&)?setid=(\d+)/)?.[1]
                return id ? `${window.location.origin}/x-new/new-set.php?setid=${id}` : undefined
            }
            // Some sites show quotes with stray backslashes, e.g. "Jolie\'s Strappado"
            let sceneTitle = (e: Element) => firstText(e)?.replace(/\\(['"\\])/g, "$1")
            if (window.location.pathname.endsWith("/new-set.php")) {
                check(Target.Scene, ".container > .row-fluid > .span12 > h3", {
                    urlSelector: _ => sceneUrl(currentSite()),
                    titleSelector: sceneTitle
                });
            }
            // Scene cards on the home page, grid and list views and search results
            check(Target.Scene, "a[href*='new-set.php?setid='] > .album-block > :is(h3, h4)", {
                observe: true,
                urlSelector: e => sceneUrl(closestUrl(e)),
                titleSelector: sceneTitle
            });
            break;
        }
        case "network:mymembersite": {
            // Videos and photosets live at "/<id>-<slug>", on mymember.site at "/<creator>/<id>-<slug>".
            // Both use the same page layout. The type shows as an icon: a play icon for videos and a
            // "content items" icon for photosets, on detail pages outside the media cards.
            let hasIcon = (icon: string) =>
                Array.from(document.querySelectorAll(`.mms-icon-${icon}`)).some(i => !i.closest(".mms-media-card"))
            // Links pad the id with zeros to three digits ("/031-title"), but the page also opens without them
            // ("/31-title") and Stash may hold either form. Search for each form: unpadded, padded to two and to three digits.
            let contentUrls = (url: string | undefined) => {
                let plain = url?.substringBefore("?").substringBefore("#")
                let match = plain?.match(/^(.*\/)0*(\d+)(-[^/]+)$/)
                if (!match) return plain
                let [_, prefix, id, slug] = match
                return [1, 2, 3].map(width => prefix + id.padStart(width, "0") + slug)
            }
            let cardLink = (e: Element) => e.closest(".mms-media-card")?.querySelector<HTMLAnchorElement>(":scope > a")?.href
            let cardTitle = (icon: string) => `.mms-media-card:has(> a[href] .badge .mms-icon-${icon}) > a + div span:not(.mms-icon)`

            // Detail pages: decide the type when the title appears, since the sites navigate without reloading
            check(Target.Scene, ".mms-sitePage h1", {
                observe: true,
                urlSelector: _ => contentUrls(currentSite()),
                displaySelector: e => hasIcon("play-filled") ? e : null
            });
            check(Target.Gallery, ".mms-sitePage h1", {
                observe: true,
                urlSelector: _ => contentUrls(currentSite()),
                displaySelector: e => hasIcon("content-items") ? e : null
            });
            // Video and photoset cards on home, listing, creator and performer pages
            check(Target.Scene, cardTitle("play-filled"), {
                observe: true,
                urlSelector: e => contentUrls(cardLink(e))
            });
            check(Target.Gallery, cardTitle("content-items"), {
                observe: true,
                urlSelector: e => contentUrls(cardLink(e))
            });
            // Performers: cards on the performer list, name links on video and photoset pages
            check(Target.Performer, ".mms-media-card:has(> a[href*='/models/']) > a + div span:not(.mms-icon)", {
                observe: true,
                urlSelector: e => cardLink(e)?.substringBefore("?")
            });
            check(Target.Performer, "a[href*='/models/']:not(.mms-media-card a)", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            break;
        }
        case "closeupmall.com":
        case "www.closeupmall.com":
        case "megamalldownloads.com":
        case "www.megamalldownloads.com": {
            // Shops with the same Shopify theme.
            // Product links may be "/products/<slug>" or "/collections/<collection>/products/<slug>" with tracking parameters.
            // Normalize to the canonical "/products/<slug>" URL.
            let productUrl = (url: string | undefined) => {
                let slug = url?.match(/\/products\/([^/?#]+)/)?.[1]
                return slug ? `https://${window.location.host.replace(/^www\./, "")}/products/${slug}` : undefined
            }
            if (window.location.pathname.includes("/products/")) {
                check(Target.Scene, "h1[itemprop='name']", {
                    urlSelector: _ => productUrl(currentSite())
                });
            }
            // Product cards on search, collection and product pages
            check(Target.Scene, "a.product-grid-item[href*='/products/']", {
                observe: true,
                urlSelector: e => productUrl(closestUrl(e)),
                titleSelector: e => e.querySelector(":scope > p")?.textContent?.trim(),
                displaySelector: e => e.querySelector(":scope > p")
            });
            break;
        }
        case "houseofgord.com":
        case "www.houseofgord.com": {
            // The site navigates with Turbo, so pages can change without a reload: check the path when elements appear
            let isScenePage = () => window.location.pathname.startsWith("/d/")
            // "Featuring:" lists performers separated by commas, then the machines used, sometimes after " - ".
            // Keywords follow after a line break. All of them link to "/b/<slug>".
            let featuredPerformers = (block: Element) => {
                let performers: Element[] = []
                let expectPerformer = true
                for (let node of Array.from(block.childNodes)) {
                    if (node.nodeName === "BR") break
                    if (node.isText()) {
                        let text = node.textContent ?? ""
                        if (text.includes("-")) break
                        if (text.includes(",")) expectPerformer = true
                    } else if (node.nodeName === "A") {
                        if (!expectPerformer) break
                        performers.push(node as Element)
                        expectPerformer = false
                    }
                }
                return performers
            }
            let isPerformer = (link: Element) => {
                let block = link.parentElement
                return !!block?.textContent?.trim().startsWith("Featuring:") && featuredPerformers(block).includes(link)
            }

            check(Target.Scene, "#main_content > div.text-2xl", {
                observe: true,
                urlSelector: _ => currentSite().substringBefore("?"),
                displaySelector: e => isScenePage() ? e : null
            });
            // Scene cards: the title link, not the thumbnail or description links
            check(Target.Scene, "a[href^='/d/']:not(:has(img, p))", {
                observe: true,
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // names use non-breaking spaces
            let performerName = (link: Element | undefined) => link?.textContent?.replace(/\s+/g, " ").trim()
            check(Target.Performer, "a[href^='/b/']", {
                observe: true,
                displaySelector: e => isPerformer(e) ? e : null,
                nameSelector: performerName
            });
            // Performer pages share "/b/<slug>" and their layout with tag and machine pages. On a performer's page,
            // the "Featuring:" lines of its scenes link back to the page itself. Its heading ("Lydia Mc Lane, page 1 of 14")
            // spells names differently, so take the name from that link ("Lydia McLane").
            let ownPerformerLink = (main: Element) => Array.from(main.querySelectorAll("a[href^='/b/']"))
                .find(a => a.getAttribute("href") === window.location.pathname && isPerformer(a))
            check(Target.Performer, "#main_content", {
                observe: true,
                displaySelector: e => ownPerformerLink(e) ? Array.from(e.querySelectorAll(":scope > div"))
                    .find(div => /, page \d+ of \d+$/.test(div.textContent?.trim() ?? "")) : null,
                urlSelector: _ => currentSite().substringBefore("?"),
                nameSelector: e => performerName(ownPerformerLink(e))
            });
            break;
        }
        case "zfx-shockwavevideo.com":
        case "www.zfx-shockwavevideo.com": {
            // Titles read "ZFX - Creep" (or "ZFX-Shockwave - ...") on movie pages, just "Creep" in the movie list
            let movieTitle = (title: string | undefined) => title?.replace(/^ZFX(-Shockwave)?\s*-\s*/, "").trim()
            if (window.location.pathname.endsWith("-movie.html")) {
                check(Target.Scene, "body > h1", {
                    urlSelector: _ => currentSite().substringBefore("?"),
                    titleSelector: e => movieTitle(e.textContent ?? undefined)
                });
            }
            // Movie list: each link holds a thumbnail and the title. Movie pages are named "...-bondage-movie.html",
            // once just "...-movie.html".
            check(Target.Scene, "a[href$='-movie.html']", {
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            // Damsels and villains lists
            check(Target.Performer, "a[href*='zfx-models/']", {
                urlSelector: e => closestUrl(e)?.substringBefore("?")
            });
            break;
        }
        case "estore.surfnetcorp.com": {
            if (window.location.pathname.startsWith("/store/zfxproductions/")) {
                // The ZFX store. Products are full movies ("ZFX - Creep-Full Movie", once "-Full-Movie") and clips
                // ("ZFX - Creep Clip 03"), a few named "ZFX-Shockwave - ..." or "ZFX- ...".
                // Links add the category ("products.cfm?fullid=<id>&id=867") and spell it "fullid" or "FullID".
                let productUrl = (url: string | undefined) => {
                    let id = url?.match(/[?&]fullid=([^&#]+)/i)?.[1]
                    return id ? `https://estore.surfnetcorp.com/store/zfxproductions/products.cfm?fullid=${id}` : undefined
                }
                let productTitle = (title: string | null | undefined) =>
                    title?.trim().replace(/^ZFX(-Shockwave)?\s*-\s*/, "").replace(/\s*-\s*Full[ -]Movie$/, "").trim()
                // Product page
                check(Target.Scene, "h1.product-info-title", {
                    urlSelector: _ => productUrl(currentSite()),
                    titleSelector: e => productTitle(e.textContent)
                });
                // Product cards in categories and best sellers. Long titles are cut off ("...") but complete in "title".
                check(Target.Scene, ".product-card h3.product-title", {
                    observe: true,
                    urlSelector: e => productUrl(e.closest(".product-card")?.querySelector<HTMLAnchorElement>("a[href*='fullid=' i]")?.href),
                    titleSelector: e => productTitle(e.getAttribute("title"))
                });
                // "You May Also Enjoy" cards on product pages
                check(Target.Scene, ".cross-sell-title", {
                    observe: true,
                    urlSelector: e => productUrl(closestUrl(e)),
                    titleSelector: e => productTitle(e.textContent)
                });
            }
            break;
        }
        case "borntobebound.com":
        case "www.borntobebound.com": {
            // WordPress blog under /updates. Update lists and single updates show the title as a link to the
            // update ("/updates/?p=<id>"). Titles contain runs of spaces ("...binding,     starring Rachel Adams").
            check(Target.Scene, "h2.art-PostHeader > a[href*='?p=']", {
                urlSelector: e => {
                    let id = closestUrl(e)?.match(/[?&]p=(\d+)/)?.[1]
                    return id ? `https://borntobebound.com/updates/?p=${id}` : undefined
                },
                titleSelector: e => e.textContent?.replace(/\s+/g, " ").trim()
            });
            break;
        }
        case "jayedwards.com":
        case "www.jayedwards.com":
        case "commerce.surfnetcorp.com": {
            // Jay Edwards DVDs have codes like "jev191", "je31", "jsv1", "jn1" and "BG-1". BG codes are written "BG-1" on
            // jayedwards.com and "bg1" in the shop, so look them up both ways.
            let dvdCodes = (series: string, number: string) => {
                let code = series.toLowerCase().replace("-", "") + parseInt(number)
                return code.startsWith("bg") ? [code, code.replace("bg", "BG-")] : [code]
            }
            if (host === "commerce.surfnetcorp.com") {
                // The shop hosts other stores, too. Product pages ("/acbuild/showdetl.cfm?...&Product_ID=2912...") show
                // the code in red at the top right, and the title before "Starring:".
                if (!document.title.startsWith("Jay Edwards") || !window.location.pathname.endsWith("/showdetl.cfm")) break
                let productCodes = (e: Element) => {
                    let match = e.textContent?.trim().match(/^(jev|jsv|je|jn|bg-?)(\d+)$/i)
                    return match ? dvdCodes(match[1], match[2]) : []
                }
                check(Target.Scene, "p[align='right'] strong > font", {
                    displaySelector: e => productCodes(e).length ? e : null,
                    codeSelector: productCodes,
                    urlSelector: currentSite,
                    titleSelector: _ => Array.from(document.querySelectorAll("font[size='5']"))
                        .find(f => f.nextElementSibling?.textContent?.includes("Starring:"))
                        ?.textContent?.replace(/\s+/g, " ").trim()
                });
                break
            }

            // DVD sales pages ("/jev-videosales02.htm", "/bgvideosales.htm", ...) show a thumbnail per DVD, which links
            // to its product page. The thumbnail's path holds the code ("videos/jev191/tn_jev19102c_jpg.jpg",
            // "indexpics/tn_je31-02.jpg", "videos/jsv01/...", "BGvideos/BG-1.jpg").
            let thumbnailCodes = (e: Element) => {
                let match = e.querySelector("img")?.getAttribute("src")?.match(/(?:^|\/|tn_)(jev|jsv|je|jn|bg-)(\d+)/i)
                return match ? dvdCodes(match[1], match[2]) : []
            }
            // The thumbnail has no text for the indicator. Show it at the code in the caption, which follows the
            // thumbnail: in the next table row ("jev191<br>layla rivera"), or below it ('BG-1<br>"Overpowered"').
            // A caption may be split into elements ("j<font>e63</font>"), so also look at short parents of the text.
            let caption = (e: Element) => {
                let code = thumbnailCodes(e)[0]
                if (!code) return null
                let pattern = new RegExp(`(?:^|[^a-z0-9])${code.replace(/^bg/, "bg-?")}(?![0-9])`, "i")
                let walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
                walker.currentNode = e
                while (walker.nextNode()) {
                    let text = walker.currentNode.textContent ?? ""
                    let parent = walker.currentNode.parentElement
                    if (text.isBlank()) continue
                    if (pattern.test(text)) return parent
                    let parentText = parent?.textContent ?? ""
                    if (parentText.length < 100 && pattern.test(parentText)) return parent
                }
                return null
            }
            check(Target.Scene, "a[href*='surfnetcorp.com/acbuild/showdetl.cfm']:has(> img)", {
                displaySelector: caption,
                codeSelector: thumbnailCodes,
                // BG DVDs show their quoted title below the code ('BG-1<br>"Overpowered"')
                titleSelector: e => e.closest("div")?.textContent
                    ?.match(/BG-\d+\s*"([^"]+)"/i)?.[1]?.replace(/\s+/g, " ").trim()
            });
            break;
        }
        case "bondagecafe.com":
        case "www.bondagecafe.com":
        case "jimweathersarchives.com":
        case "www.jimweathersarchives.com": {
            // Jim Weathers' members site and store share their updates. Titles start with the update's code, which is
            // "wmbcv-1296", "wmbc20040731-1" or "jwv0025", followed by ": <title>" on Bondage Cafe and " - <performer>"
            // in the store. Re-releases start with "Updated: ". Updates without a number, like "interview: Christina
            // Carter", have no code.
            let codePrefix = /^(?:updated:\s*)?([a-z]+-?\d+(?:-\d+)?)\s*(?::|-\s)\s*/i
            let titleCode = (e: Element) => e.textContent?.trim().match(codePrefix)?.[1]
            if (host.endsWith("bondagecafe.com")) {
                let sceneTitle = (e: Element) => e.textContent?.trim().replace(codePrefix, "")
                // Update pages show one update block, performer pages one per update. Their links lead to the update.
                check(Target.Scene, ".update_block span.update_title", {
                    urlSelector: e => e.closest(".update_block")?.querySelector<HTMLAnchorElement>("a[href*='/updates/']")?.href
                        ?? (window.location.pathname.startsWith("/updates/") ? currentSite().substringBefore('?') : undefined),
                    codeSelector: titleCode,
                    titleSelector: sceneTitle
                });
                // Update cards on the front page and update lists
                check(Target.Scene, ".updateItem h4 > a[href*='/updates/']", {
                    urlSelector: e => closestUrl(e)?.substringBefore('?'),
                    codeSelector: titleCode,
                    titleSelector: sceneTitle
                });
                if (window.location.pathname.startsWith("/models/") && !window.location.pathname.endsWith("/models.html")) {
                    check(Target.Performer, "h2.title:has(> a[href*='/models/models.html'])", {
                        urlSelector: _ => currentSite().substringBefore('?'),
                        nameSelector: e => e.lastChild?.textContent?.replace(/^\s*\/\s*/, "").trim()
                    });
                }
                // Performer links on update cards and pages, and the performer list
                check(Target.Performer, ".tour_update_models > a[href*='/models/'], .model > p > a[href*='/models/']", {
                    urlSelector: e => closestUrl(e)?.substringBefore('?')
                });
            } else {
                // Store pages of an update are "<name>.html", "<name>_vids.html", "<name>_highres.html" and
                // "<name>_caps.html". Titles hold the performer rather than a title, so only match by code and URL.
                let sceneUrls = (url: string | undefined) => {
                    let base = url?.substringBefore('?').substringBefore('#').match(/^(.*\/store\/scenes\/.+?)(?:_[a-z]+)?\.html$/)?.[1]
                    return base ? [`${base}.html`, `${base}_vids.html`] : undefined
                }
                if (window.location.pathname.startsWith("/store/scenes/")) {
                    check(Target.Scene, "div.title_bar > span", {
                        urlSelector: _ => sceneUrls(currentSite()),
                        codeSelector: titleCode,
                        titleSelector: null
                    });
                } else if (window.location.pathname.startsWith("/store/models/")) {
                    check(Target.Performer, "div.title_bar > span.title_bar_hilite", {
                        urlSelector: _ => currentSite().substringBefore('?')
                    });
                }
                // Update cards on category, search, performer and update pages
                check(Target.Scene, ".update_details > a[href*='/store/scenes/']:not(:has(img))", {
                    observe: true,
                    urlSelector: e => sceneUrls(closestUrl(e)),
                    codeSelector: titleCode,
                    titleSelector: null
                });
                check(Target.Performer, ".update_details .update_models > a[href*='/store/models/']", {
                    observe: true,
                    urlSelector: e => closestUrl(e)?.substringBefore('?')
                });
            }
            break;
        }
        default:
            console.warn("No configuration for website found.");
            break;
    }
}
