import "./style/main_important.scss";
import "./util/booleanUtils";
import "./util/nodeUtils";
import "./util/stringUtils";
import {initEndpointSettings} from "./settings/endpoints";
import {initSettingsWindow} from "./settings/settings";
import {initMenu} from "./settings/menu";
import {initGeneralSettings} from "./settings/general";
import {runStashChecker} from "./stashChecker";
import {initStatistics} from "./settings/statistics";
import {initDisplaySettings} from "./settings/display";
import {setTheme} from "./style/theme";
import {initTooltip} from "./tooltip/tooltipElement";
import {onBodyReplaced} from "./observer";

(async function () {
    await initTooltip();
    initSettingsWindow();
    initStatistics();
    initGeneralSettings();
    initDisplaySettings();

    setTheme();

    await initEndpointSettings();
    await initMenu();

    // Some sites (e.g. those using Turbo) navigate by replacing <body>. Move our tooltip and settings window
    // into the new body. Pages restored from a cache can contain copies of them and of symbols, without their
    // event listeners: remove those, the observers check the elements again. This runs before the observers
    // registered later, because mutation observers are notified in the order they were created.
    let ownElements = "#stashChecker-tooltipWindow, #stashChecker-settingsModal"
    onBodyReplaced((body, removed) => {
        body.querySelectorAll(`.stashCheckerSymbol, ${ownElements}`).forEach(e => e.remove())
        removed.filter(n => n instanceof Element)
            .flatMap(n => Array.from((n as Element).querySelectorAll(ownElements)))
            .forEach(e => body.append(e))
    })

    await runStashChecker();
})();
