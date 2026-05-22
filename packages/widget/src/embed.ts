// packages/widget/src/embed.ts
/**
 * Vanilla script-tag entry point.
 *
 * The built output of this file is served as a CDN asset or npm-hosted script.
 * The host site embeds it like:
 *
 *   <script
 *     src="https://cdn.nexus.dev/widget.js"
 *     data-agent-id="<uuid>"
 *     data-api-key="<key>"
 *     data-position="bottom-right"
 *     data-primary-color="#f59e0b"
 *     data-agent-name="Support Agent"
 *     data-welcome-message="Hi! How can I help?"
 *     data-api-base-url="https://api.yourapp.com/api/v1"
 *   ></script>
 *
 * Reads config from the script tag's data-* attributes so no extra JS is
 * needed on the host site. Mounts into a Shadow DOM so widget styles never
 * bleed into the host page.
 */

import { createElement }       from "react";
import { createRoot }          from "react-dom/client";
import { NexusWidget }         from "./Widget";
import type { NexusWidgetProps } from "./Widget";

function mount() {
  // Locate this script tag to read its data attributes
  const script = (
    document.currentScript ??
    document.querySelector("script[data-agent-id]")
  ) as HTMLScriptElement | null;

  if (!script) {
    console.warn("[Nexus] Could not find script tag with data-agent-id.");
    return;
  }

  const d = script.dataset;

  const props: NexusWidgetProps = {
    agentId:        d.agentId        ?? "",
    apiKey:         d.apiKey         ?? "",
    apiBaseUrl:     d.apiBaseUrl,
    agentName:      d.agentName,
    welcomeMessage: d.welcomeMessage,
    primaryColor:   d.primaryColor,
    position:       (d.position as NexusWidgetProps["position"]) ?? "bottom-right",
    endUserId:      d.endUserId,
  };

  if (!props.agentId || !props.apiKey) {
    console.warn("[Nexus] data-agent-id and data-api-key are required.");
    return;
  }

  // Mount into an isolated container appended to <body>
  const host = document.createElement("div");
  host.id    = "nexus-widget-root";
  document.body.appendChild(host);

  // Shadow DOM — completely isolates widget styles from the host page
  const shadow = host.attachShadow({ mode: "open" });
  const mount  = document.createElement("div");
  shadow.appendChild(mount);

  createRoot(mount).render(createElement(NexusWidget, props));
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mount);
} else {
  mount();
}