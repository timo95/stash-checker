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

/**
 * Create our elements in <body>: the tooltip and the settings window.
 */
async function initElements() {
    await initTooltip();
    initSettingsWindow();
    initStatistics();
    initGeneralSettings();
    initDisplaySettings();
    await initEndpointSettings();
}

(async function () {
    await initElements();
    setTheme();
    await initMenu();

    // Some sites (e.g. those using Turbo) navigate by replacing <body>. Create our elements again in the new body.
    // Pages restored from a cache can contain copies of them and of symbols, without their event listeners:
    // remove those, the observers check the elements again. This runs before the observers registered later,
    // because mutation observers are notified in the order they were created.
    onBodyReplaced(body => {
        body.querySelectorAll(".stashCheckerSymbol, #stashChecker-tooltipWindow, #stashChecker-settingsModal")
            .forEach(e => e.remove())
        void initElements()
    })

    await runStashChecker();
})();
