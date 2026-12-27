// Preserve links bookmarked on the previous PEIS-specific homepage.
(function () {
  "use strict";
  const legacy = new Set(["#lucevia-introduction", "#intelligence-flow", "#evaluation-chain", "#capabilities", "#use-cases", "#trust"]);
  if (legacy.has(window.location.hash)) window.location.replace("peis-overview.html" + window.location.hash);
})();
